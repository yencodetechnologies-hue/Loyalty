import { beforeAll, afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.OTP_DEV_ECHO = "true";
process.env.STAMP_DUPLICATE_WINDOW_SECONDS = "0";
process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.QR_SECRET = "test-qr-secret";
process.env.ADMIN_EMAIL = "admin@gmail.com";
process.env.ADMIN_PASSWORD = "123456";
process.env.SEED_DEMO = "false";

let repl: MongoMemoryReplSet;
let app: import("express").Express;

async function loginAdmin() {
  const res = await request(app).post("/api/auth/admin/login").send({
    email: "admin@gmail.com",
    password: "123456",
  });
  expect(res.status).toBe(200);
  return res.body.data.accessToken as string;
}

async function createShop(adminToken: string, suffix: string) {
  const res = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Shop ${suffix}`,
      ownerName: `Owner ${suffix}`,
      mobile: `90000000${suffix}`,
      email: `owner${suffix}@shop.local`,
      password: "Shop@12345",
      category: "Juice",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Test shop",
      status: "active",
    });
  expect(res.status).toBe(201);
  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: `owner${suffix}@shop.local`,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);
  return { shopId: res.body.data.shop._id as string, token: login.body.data.accessToken as string };
}

async function createOffer(shopToken: string) {
  const res = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title: "Buy 5 Juices, Get 1 Free",
      description: "Five stamps unlock a free juice",
      rewardType: "stamps",
      requiredStamps: 5,
      rewardDescription: "1 Free Juice",
      rewardQuantity: 1,
      startDate: new Date(Date.now() - 86400000).toISOString(),
      expiryDate: new Date(Date.now() + 86400000 * 30).toISOString(),
      terms: "One stamp per purchase",
      status: "active",
      repeatable: true,
    });
  expect(res.status).toBe(201);
  return res.body.data._id as string;
}

async function registerCustomer(mobile: string) {
  const created = await request(app).post("/api/auth/customer/register").send({
    fullName: "Test Customer",
    mobile,
    email: `${mobile}@customer.local`,
  });
  expect(created.status).toBe(201);
  expect(created.body.data.devOtp).toBeTruthy();
  const verified = await request(app).post("/api/auth/customer/verify-otp").send({
    mobile,
    otp: created.body.data.devOtp,
    purpose: "register",
  });
  expect(verified.status).toBe(200);
  return verified.body.data.accessToken as string;
}

async function scanAndAward(customerToken: string, shopToken: string, offerId: string, key: string, extra: Record<string, unknown> = {}) {
  const qr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customerToken}`).send({});
  expect(qr.status).toBe(200);
  const verified = await request(app)
    .post("/api/qr/verify")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({ token: qr.body.data.token });
  expect(verified.status).toBe(200);
  const award = await request(app)
    .post("/api/loyalty/award-stamp")
    .set("Authorization", `Bearer ${shopToken}`)
    .set("Idempotency-Key", key)
    .send({
      scanTicket: verified.body.data.scanTicket,
      offerId,
      confirmed: true,
      currentStamps: 99,
      ...extra,
    });
  return { qr, verified, award };
}

beforeAll(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = repl.getUri();
  const { connectDb } = await import("../src/config/db");
  const { seed } = await import("../src/seed");
  const { createApp } = await import("../src/app");
  await connectDb(repl.getUri());
  await seed();
  app = createApp();
}, 180000);

afterAll(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});

describe("loyalty security workflow", () => {
  it("rejects an invalid QR signature", async () => {
    const admin = await loginAdmin();
    const shop = await createShop(admin, "11");
    const res = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: "not-a-valid-qr-token" });
    expect(res.status).toBe(401);
  });

  it("awards stamps on the server, unlocks one reward, and rejects duplicate redemption", async () => {
    const admin = await loginAdmin();
    const shop = await createShop(admin, "12");
    const settings = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { loyalty: { autoResetAfterRedemption: true } } });
    expect(settings.status).toBe(200);
    const offerId = await createOffer(shop.token);
    const customer = await registerCustomer("9876500012");

    let lastCard: { currentStamps: number; rewardAvailable: boolean } | null = null;
    for (let i = 1; i <= 5; i += 1) {
      const result = await scanAndAward(customer, shop.token, offerId, `stamp-${i}`);
      expect(result.award.status).toBe(200);
      lastCard = result.award.body.data.card;
      expect(lastCard?.currentStamps).toBe(i);
    }
    expect(lastCard?.rewardAvailable).toBe(true);

    const cards = await request(app).get("/api/loyalty/my-cards").set("Authorization", `Bearer ${customer}`);
    expect(cards.status).toBe(200);
    expect(cards.body.data[0].currentStamps).toBe(5);
    expect(cards.body.data[0].rewardAvailable).toBe(true);

    const rewards = await request(app).get("/api/loyalty/my-rewards").set("Authorization", `Bearer ${customer}`);
    expect(rewards.body.data.filter((item: { status: string }) => item.status === "available")).toHaveLength(1);
    const rewardId = rewards.body.data[0]._id as string;

    const qr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customer}`).send({});
    const verified = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: qr.body.data.token });
    expect(verified.status).toBe(200);

    const replay = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: qr.body.data.token });
    expect(replay.status).toBe(400);

    const redeem = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "redeem-1")
      .send({ scanTicket: verified.body.data.scanTicket, rewardId, confirmed: true });
    expect(redeem.status).toBe(200);

    const againQr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customer}`).send({});
    const againVerified = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: againQr.body.data.token });
    const duplicate = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "redeem-2")
      .send({ scanTicket: againVerified.body.data.scanTicket, rewardId, confirmed: true });
    expect(duplicate.status).toBeGreaterThanOrEqual(400);

    const after = await request(app).get("/api/loyalty/my-rewards?status=redeemed").set("Authorization", `Bearer ${customer}`);
    expect(after.body.data.some((item: { _id: string }) => item._id === rewardId)).toBe(true);

    const reset = await request(app).get("/api/loyalty/my-cards").set("Authorization", `Bearer ${customer}`);
    expect(reset.body.data[0].currentStamps).toBe(0);
    expect(reset.body.data[0].cycle).toBe(2);
  });

  it("returns the original result for a repeated idempotency key", async () => {
    const admin = await loginAdmin();
    const shop = await createShop(admin, "13");
    const offerId = await createOffer(shop.token);
    const customer = await registerCustomer("9876500013");
    const first = await scanAndAward(customer, shop.token, offerId, "same-key");
    expect(first.award.status).toBe(200);
    const second = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "same-key")
      .send({
        scanTicket: first.verified.body.data.scanTicket,
        offerId,
        confirmed: true,
      });
    expect(second.status).toBe(200);
    expect(second.body.data.duplicate).toBe(true);
    const cards = await request(app).get("/api/loyalty/my-cards").set("Authorization", `Bearer ${customer}`);
    expect(cards.body.data[0].currentStamps).toBe(1);
  });

  it("prevents a shop from reading another shop's customers and blocks customer stamp writes", async () => {
    const admin = await loginAdmin();
    const shopA = await createShop(admin, "14");
    const shopB = await createShop(admin, "15");
    const offerId = await createOffer(shopA.token);
    const customer = await registerCustomer("9876500014");
    const stamped = await scanAndAward(customer, shopA.token, offerId, "iso-1");
    expect(stamped.award.status).toBe(200);

    const otherCustomers = await request(app).get("/api/shop/customers").set("Authorization", `Bearer ${shopB.token}`);
    expect(otherCustomers.status).toBe(200);
    expect(otherCustomers.body.data.items).toHaveLength(0);

    const otherTransactions = await request(app).get("/api/shop/transactions").set("Authorization", `Bearer ${shopA.token}`);
    expect(otherTransactions.body.data.items.length).toBeGreaterThan(0);
    const isolated = await request(app).get("/api/shop/transactions").set("Authorization", `Bearer ${shopB.token}`);
    expect(isolated.body.data.items).toHaveLength(0);

    const forbidden = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${customer}`)
      .set("Idempotency-Key", "customer-write")
      .send({ scanTicket: stamped.verified.body.data.scanTicket, offerId, confirmed: true });
    expect(forbidden.status).toBe(403);
  });

  it("rejects an expired OTP and rate-limits repeated OTP sends", async () => {
    const mobile = "9876500016";
    const created = await request(app).post("/api/auth/customer/register").send({
      fullName: "Otp Customer",
      mobile,
    });
    expect(created.status).toBe(201);
    const { OtpChallenge } = await import("../src/models/OtpChallenge");
    await OtpChallenge.updateMany({ mobile }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expired = await request(app).post("/api/auth/customer/verify-otp").send({
      mobile,
      otp: created.body.data.devOtp,
      purpose: "register",
    });
    expect(expired.status).toBe(400);

    const limitedMobile = "9876500017";
    const first = await request(app).post("/api/auth/customer/register").send({
      fullName: "Limit Customer",
      mobile: limitedMobile,
    });
    expect(first.status).toBe(201);
    let limited = false;
    for (let i = 0; i < 6; i += 1) {
      const sent = await request(app).post("/api/auth/customer/send-otp").send({
        mobile: limitedMobile,
        purpose: "register",
      });
      if (sent.status === 400) limited = true;
    }
    expect(limited).toBe(true);
  });

  it("rejects an expired QR session", async () => {
    const admin = await loginAdmin();
    const shop = await createShop(admin, "18");
    const customer = await registerCustomer("9876500018");
    const qr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customer}`).send({});
    const { QrSession } = await import("../src/models/QrSession");
    await QrSession.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const verified = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: qr.body.data.token });
    expect(verified.status).toBe(401);
  });
});
