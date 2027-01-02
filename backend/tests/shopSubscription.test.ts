import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { Shop } from "../src/models/Shop";
import { ShopSubscription } from "../src/models/ShopSubscription";
import { SubscriptionPlan } from "../src/models/SubscriptionPlan";
import { SubscriptionTransaction } from "../src/models/SubscriptionTransaction";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "subscription-test-access-secret";
process.env.JWT_REFRESH_SECRET = "subscription-test-refresh-secret";
process.env.QR_SECRET = "subscription-test-qr-secret";
process.env.ADMIN_EMAIL = "subscription-admin@gmail.com";
process.env.ADMIN_PASSWORD = "SubscriptionAdmin@12345";
process.env.SEED_DEMO = "false";
process.env.RAZORPAY_KEY_ID = "rzp_test_subscription_key";
process.env.RAZORPAY_KEY_SECRET = "subscription-test-key-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "subscription-test-webhook-secret";

let repl: MongoMemoryReplSet;
let app: import("express").Express;
let orderSequence = 0;
let gatewayOrderAmount: number | undefined;
let gatewayAuthenticationFailure = false;
const orderRequests = new Map<string, Record<string, unknown>>();
const payments = new Map<string, Record<string, unknown>>();

function gatewayResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function loginAdmin() {
  const response = await request(app).post("/api/auth/admin/login").send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}

async function createShop(adminToken: string, suffix: string) {
  const email = `subscription-owner-${suffix}@shop.local`;
  const created = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Subscription Shop ${suffix}`,
      ownerName: `Subscription Owner ${suffix}`,
      mobile: `94000000${suffix}`,
      email,
      password: "Shop@12345",
      category: "Cafe",
      address: "18 Billing Road",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Subscription billing integration test",
      status: "active",
    });
  expect(created.status).toBe(201);
  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: email,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);
  const owner = await User.findOne({ email });
  expect(owner).not.toBeNull();
  return {
    id: created.body.data.shop._id as string,
    email,
    token: login.body.data.accessToken as string,
  };
}

async function planIds(token: string) {
  const response = await request(app)
    .get("/api/shop/subscription")
    .set("Authorization", `Bearer ${token}`);
  expect(response.status).toBe(200);
  const plans = response.body.data.plans as Array<{ _id: string; name: string }>;
  return {
    response,
    trial: plans.find((plan) => plan.name === "Free Trial")!,
    premium: plans.find((plan) => plan.name === "Premium")!,
  };
}

async function startOrder(token: string, planId: string) {
  return request(app)
    .post("/api/shop/subscription/checkout")
    .set("Authorization", `Bearer ${token}`)
    .send({ planId });
}

function paymentSignature(orderId: string, paymentId: string) {
  return createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

function makeCapturedPayment(orderId: string, paymentId: string, amount = 900_000) {
  const payment = {
    id: paymentId,
    order_id: orderId,
    amount,
    currency: "INR",
    status: "captured",
    method: "card",
    created_at: Math.floor(Date.now() / 1000),
  };
  payments.set(paymentId, payment);
  return payment;
}

async function verifyPayment(token: string, orderId: string, paymentId: string) {
  return request(app)
    .post("/api/shop/subscription/verify")
    .set("Authorization", `Bearer ${token}`)
    .send({
      orderId,
      paymentId,
      signature: paymentSignature(orderId, paymentId),
    });
}

beforeAll(async () => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (url.endsWith("/orders") && method === "POST") {
      if (gatewayAuthenticationFailure) {
        return gatewayResponse({ error: { description: "Authentication failed" } }, 401);
      }
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      const id = `order_test_${++orderSequence}`;
      orderRequests.set(id, body);
      return gatewayResponse({
        id,
        amount: gatewayOrderAmount ?? body.amount,
        currency: body.currency,
        status: "created",
      });
    }
    const captureMatch = url.match(/\/payments\/([^/]+)\/capture$/);
    if (captureMatch) {
      const paymentId = decodeURIComponent(captureMatch[1]);
      const payment = payments.get(paymentId);
      if (!payment) return gatewayResponse({ error: { description: "Payment not found" } }, 404);
      const captured = { ...payment, status: "captured" };
      payments.set(paymentId, captured);
      return gatewayResponse(captured);
    }
    const paymentMatch = url.match(/\/payments\/([^/]+)$/);
    if (paymentMatch) {
      const payment = payments.get(decodeURIComponent(paymentMatch[1]));
      return payment ? gatewayResponse(payment) : gatewayResponse({ error: { description: "Payment not found" } }, 404);
    }
    throw new Error(`Unexpected Razorpay test request: ${method} ${url}`);
  });

  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = repl.getUri();
  const { connectDb } = await import("../src/config/db");
  const { seed } = await import("../src/seed");
  const { createApp } = await import("../src/app");
  await connectDb(repl.getUri());
  await seed();
  app = createApp();
}, 180_000);

afterAll(async () => {
  vi.restoreAllMocks();
  await mongoose.disconnect();
  if (repl) await repl.stop();
});

describe("shop subscription lifecycle and billing", () => {
  it("reports invalid Razorpay credentials without activating a subscription", async () => {
    const shop = await createShop(await loginAdmin(), "39");
    const { premium } = await planIds(shop.token);
    gatewayAuthenticationFailure = true;
    const checkout = await startOrder(shop.token, premium._id);
    gatewayAuthenticationFailure = false;

    expect(checkout.status).toBe(503);
    expect(checkout.body.error.message).toMatch(/matching key ID and secret/i);
    expect(await SubscriptionTransaction.countDocuments({ shopId: shop.id, status: "failed" })).toBe(1);
    expect(await ShopSubscription.countDocuments({ shopId: shop.id, status: "active" })).toBe(0);
  });

  it("rejects a Razorpay order whose amount does not match the stored transaction", async () => {
    const shop = await createShop(await loginAdmin(), "40");
    const { premium } = await planIds(shop.token);
    gatewayOrderAmount = 100;
    const checkout = await startOrder(shop.token, premium._id);
    gatewayOrderAmount = undefined;

    expect(checkout.status).toBe(502);
    expect(await SubscriptionTransaction.countDocuments({ shopId: shop.id, status: "failed" })).toBe(1);
    expect(await ShopSubscription.countDocuments({ shopId: shop.id, status: "active" })).toBe(0);
  });

  it("starts a persistent 30-day trial once and expires it without affecting another shop", async () => {
    const adminToken = await loginAdmin();
    const shopA = await createShop(adminToken, "41");
    const shopB = await createShop(adminToken, "42");
    const { response, trial, premium } = await planIds(shopA.token);
    expect(response.body.data.plans).toHaveLength(2);
    expect(trial.trialDays).toBe(30);
    expect(premium.priceMonthly).toBe(9000);
    expect(premium.entitlements).toEqual(["staff_management", "report_exports", "offer_images"]);

    const started = await startOrder(shopA.token, trial._id);
    expect(started.status).toBe(201);
    expect(started.body.data.free).toBe(true);
    const subscription = await ShopSubscription.findById(started.body.data.current._id);
    expect(subscription?.status).toBe("active");
    expect(subscription?.trialShopId).toBeDefined();
    expect(subscription?.entitlements).toContain("staff_management");
    expect(subscription!.currentPeriodEnd!.getTime() - subscription!.currentPeriodStart!.getTime()).toBe(30 * 86_400_000);

    const duplicate = await startOrder(shopA.token, trial._id);
    expect(duplicate.status).toBe(409);
    const shopBCurrent = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${shopB.token}`);
    expect(shopBCurrent.status).toBe(200);
    expect(shopBCurrent.body.data.current).toBeNull();

    await ShopSubscription.updateOne(
      { _id: subscription!._id },
      { $set: { currentPeriodEnd: new Date(Date.now() - 60_000) } },
    );
    const { runMaintenance } = await import("../src/jobs/maintenance");
    await runMaintenance();
    const expired = await ShopSubscription.findById(subscription!._id);
    expect(expired?.status).toBe("expired");
    const current = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${shopA.token}`);
    expect(current.body.data.current).toBeNull();
    expect(await startOrder(shopA.token, trial._id).then((response) => response.status)).toBe(409);
    expect(await request(app).get("/api/shop/staff").set("Authorization", `Bearer ${shopA.token}`).then((response) => response.status)).toBe(403);

    const relogin = await request(app).post("/api/auth/shop/login").send({
      identifier: shopA.email,
      password: "Shop@12345",
    });
    expect(relogin.status).toBe(200);
    const persisted = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${relogin.body.data.accessToken}`);
    expect(persisted.body.data.current).toBeNull();
    expect(persisted.body.data.trialUsedPlanIds).toContain(trial._id);
  });

  it("activates Premium only after Razorpay verification, records billing and downloads a scoped invoice", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "43");
    const otherShop = await createShop(adminToken, "44");
    const { trial, premium } = await planIds(shop.token);
    const trialStart = await startOrder(shop.token, trial._id);
    expect(trialStart.status).toBe(201);

    const checkout = await startOrder(shop.token, premium._id);
    expect(checkout.status).toBe(201);
    expect(checkout.body.data).toMatchObject({
      keyId: process.env.RAZORPAY_KEY_ID,
      amount: 900_000,
      currency: "INR",
    });
    expect(checkout.body.data).not.toHaveProperty("keySecret");
    expect(orderRequests.get(checkout.body.data.orderId)).toMatchObject({
      amount: 900_000,
      currency: "INR",
      payment_capture: 1,
    });
    const beforePayment = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(beforePayment.body.data.current.planName).toBe("Free Trial");

    const paymentId = "pay_test_premium_43";
    makeCapturedPayment(checkout.body.data.orderId, paymentId);
    const invalidSignature = await request(app)
      .post("/api/shop/subscription/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ orderId: checkout.body.data.orderId, paymentId, signature: "0".repeat(64) });
    expect(invalidSignature.status).toBe(400);
    expect((await SubscriptionTransaction.findOne({ orderId: checkout.body.data.orderId }))?.status).toBe("pending");

    const verified = await verifyPayment(shop.token, checkout.body.data.orderId, paymentId);
    expect(verified.status).toBe(200);
    expect(verified.body.data).toMatchObject({
      transactionId: checkout.body.data.transactionId,
      paymentId,
      amount: 900_000,
      status: "paid",
      method: "card",
    });
    expect(verified.body.data.invoiceNumber).toMatch(/^LR-\d{6}-\d{6}$/);

    const active = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(active.body.data.current).toMatchObject({
      planName: "Premium",
      amountMonthly: 9000,
      status: "active",
    });
    expect(active.body.data.current.cancelAtCycleEnd).toBe(false);
    expect(await ShopSubscription.findOne({ shopId: shop.id, planId: trial._id }).then((item) => item?.status)).toBe("cancelled");

    const relogin = await request(app).post("/api/auth/shop/login").send({
      identifier: shop.email,
      password: "Shop@12345",
    });
    const reloginCurrent = await request(app)
      .get("/api/shop/subscription")
      .set("Authorization", `Bearer ${relogin.body.data.accessToken}`);
    expect(reloginCurrent.body.data.current.planName).toBe("Premium");

    const transactions = await request(app)
      .get("/api/shop/subscription/transactions")
      .set("Authorization", `Bearer ${shop.token}`)
      .query({ status: "paid", page: 1, limit: 5 });
    expect(transactions.status).toBe(200);
    expect(transactions.body.data).toMatchObject({ total: 1, page: 1 });
    const transaction = transactions.body.data.items[0] as { _id: string; invoiceNumber: string };

    const invoice = await request(app)
      .get(`/api/shop/subscription/transactions/${transaction._id}/invoice`)
      .set("Authorization", `Bearer ${shop.token}`);
    expect(invoice.status).toBe(200);
    expect(invoice.headers["content-disposition"]).toContain(`${transaction.invoiceNumber}.html`);
    expect(invoice.text).toContain("Subscription Shop 43");
    expect(invoice.text).toContain("₹9,000");
    expect(invoice.text).toContain("does not claim to be a GST tax invoice");

    const crossShopInvoice = await request(app)
      .get(`/api/shop/subscription/transactions/${transaction._id}/invoice`)
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(crossShopInvoice.status).toBe(404);
    const crossShopTransactions = await request(app)
      .get("/api/shop/subscription/transactions")
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(crossShopTransactions.body.data.total).toBe(0);

    const body = {
      event: "payment.captured",
      payload: { payment: { entity: payments.get(paymentId) } },
    };
    const rawBody = JSON.stringify(body);
    const webhookSignature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(rawBody)
      .digest("hex");
    const webhook = () => request(app)
      .post("/api/payments/razorpay/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", webhookSignature)
      .set("x-razorpay-event-id", "evt_subscription_capture_43")
      .send(rawBody);
    expect((await webhook()).status).toBe(200);
    expect((await webhook()).status).toBe(200);
    expect(await SubscriptionTransaction.countDocuments({ shopId: shop.id, status: "paid" })).toBe(1);

    const cancelled = await request(app)
      .post("/api/shop/subscription/cancel")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.cancelAtCycleEnd).toBe(true);
    expect(cancelled.body.data.status).toBe("cancelled");
    expect(await request(app)
      .get("/api/shop/staff")
      .set("Authorization", `Bearer ${shop.token}`)
      .then((response) => response.status)).toBe(200);

    await ShopSubscription.updateOne(
      { _id: active.body.data.current._id },
      { $set: { currentPeriodEnd: new Date(Date.now() - 60_000) } },
    );
    const { runMaintenance } = await import("../src/jobs/maintenance");
    await runMaintenance();
    expect(await ShopSubscription.findById(active.body.data.current._id).then((item) => item?.status)).toBe("expired");
    expect(await request(app)
      .get("/api/shop/staff")
      .set("Authorization", `Bearer ${shop.token}`)
      .then((response) => response.status)).toBe(403);
  });

  it("records each failed order attempt and supports a verified manual renewal", async () => {
    const shop = await createShop(await loginAdmin(), "45");
    const { premium } = await planIds(shop.token);
    const first = await startOrder(shop.token, premium._id);
    expect(first.status).toBe(201);
    const retrySameOrder = await startOrder(shop.token, premium._id);
    expect(retrySameOrder.body.data.orderId).toBe(first.body.data.orderId);
    expect(await SubscriptionTransaction.countDocuments({ shopId: shop.id })).toBe(1);

    const failed = await request(app)
      .post("/api/shop/subscription/payment-failure")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({
        orderId: first.body.data.orderId,
        paymentId: "pay_test_failed_45",
        status: "failed",
        reason: "Card declined",
      });
    expect(failed.status).toBe(200);
    expect(failed.body.data).toMatchObject({ status: "failed", failureReason: "Card declined" });
    expect(await ShopSubscription.findById(first.body.data.subscriptionId).then((item) => item?.status)).toBe("failed");

    const second = await startOrder(shop.token, premium._id);
    const failedAgain = await request(app)
      .post("/api/shop/subscription/payment-failure")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({
        orderId: second.body.data.orderId,
        paymentId: "pay_test_failed_45_second",
        status: "failed",
        reason: "Insufficient funds",
      });
    expect(failedAgain.status).toBe(200);

    const third = await startOrder(shop.token, premium._id);
    const authorized = makeCapturedPayment(third.body.data.orderId, "pay_test_renewal_45");
    payments.set("pay_test_renewal_45", { ...authorized, status: "authorized" });
    expect((await verifyPayment(shop.token, third.body.data.orderId, "pay_test_renewal_45")).status).toBe(200);

    const active = await ShopSubscription.findById(third.body.data.subscriptionId);
    expect(active).toMatchObject({ status: "active", amountMonthly: 9000 });
    const filtered = await request(app)
      .get("/api/shop/subscription/transactions")
      .set("Authorization", `Bearer ${shop.token}`)
      .query({ status: "failed", page: 1, limit: 1 });
    expect(filtered.body.data).toMatchObject({ total: 2, pages: 2, items: [{ status: "failed" }] });
    expect(await SubscriptionTransaction.countDocuments({ shopId: shop.id, status: "paid" })).toBe(1);
  });
});
