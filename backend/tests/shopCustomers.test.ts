import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { LoyaltyTransaction } from "../src/models/LoyaltyTransaction";
import { Reward } from "../src/models/Reward";
import { ShopCustomer } from "../src/models/ShopCustomer";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.OTP_DEV_ECHO = "true";
process.env.STAMP_DUPLICATE_WINDOW_SECONDS = "0";
process.env.JWT_ACCESS_SECRET = "shop-customer-test-access-secret";
process.env.JWT_REFRESH_SECRET = "shop-customer-test-refresh-secret";
process.env.QR_SECRET = "shop-customer-test-qr-secret";
process.env.ADMIN_EMAIL = "shop-customer-admin@gmail.com";
process.env.ADMIN_PASSWORD = "ShopCustomer@12345";
process.env.SEED_DEMO = "false";

let repl: MongoMemoryReplSet;
let app: import("express").Express;

async function loginAdmin() {
  const response = await request(app).post("/api/auth/admin/login").send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}

async function createShop(adminToken: string, suffix: string) {
  const response = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Customer Status Shop ${suffix}`,
      ownerName: `Customer Status Owner ${suffix}`,
      mobile: `92000000${suffix}`,
      email: `customer-status-owner-${suffix}@shop.local`,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Customer status test shop",
      status: "active",
    });
  expect(response.status).toBe(201);
  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: `customer-status-owner-${suffix}@shop.local`,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);
  return {
    id: response.body.data.shop._id as string,
    token: login.body.data.accessToken as string,
  };
}

async function createOffer(shopToken: string, title: string) {
  const response = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title,
      description: "Customer status test offer",
      rewardType: "stamps",
      requiredStamps: 1,
      rewardDescription: "Free drink",
      rewardQuantity: 1,
      startDate: new Date(Date.now() - 60_000).toISOString(),
      expiryDate: new Date(Date.now() + 86_400_000).toISOString(),
      terms: "Test terms",
      status: "active",
      repeatable: true,
    });
  expect(response.status).toBe(201);
  return response.body.data._id as string;
}

async function registerCustomer(mobile: string) {
  const registered = await request(app).post("/api/auth/customer/register").send({
    fullName: `Customer ${mobile.slice(-4)}`,
    mobile,
  });
  expect(registered.status).toBe(201);
  const sent = await request(app).post("/api/auth/customer/send-otp").send({ mobile, purpose: "login" });
  expect(sent.status).toBe(200);
  const verified = await request(app).post("/api/auth/customer/verify-otp").send({
    mobile,
    otp: sent.body.data.devOtp,
    purpose: "login",
  });
  expect(verified.status).toBe(200);
  return verified.body.data.accessToken as string;
}

async function generateAndVerify(customerToken: string, shopToken: string, offerId: string) {
  const generated = await request(app)
    .post("/api/qr/generate")
    .set("Authorization", `Bearer ${customerToken}`)
    .send({ offerId });
  expect(generated.status).toBe(200);
  const verified = await request(app)
    .post("/api/qr/verify")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({ token: generated.body.data.token });
  return verified;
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
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});

describe("shop customer status", () => {
  it("counts, filters, searches, and enforces shop-scoped inactive customers without losing records", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "81");
    const otherShop = await createShop(adminToken, "82");
    const shopOfferId = await createOffer(shop.token, "Status Shop Reward");
    const otherShopOfferId = await createOffer(otherShop.token, "Other Shop Reward");
    const customerToken = await registerCustomer("9876500081");
    await registerCustomer("9876500082");
    const customer = await User.findOne({ mobile: "9876500081" });
    const otherCustomer = await User.findOne({ mobile: "9876500082" });
    expect(customer).not.toBeNull();
    expect(otherCustomer).not.toBeNull();

    await LoyaltyCard.create({
      customerId: customer!._id,
      shopId: shop.id,
      offerId: shopOfferId,
    });
    await LoyaltyCard.create({
      customerId: otherCustomer!._id,
      shopId: shop.id,
      offerId: shopOfferId,
    });
    await LoyaltyCard.create({
      customerId: customer!._id,
      shopId: otherShop.id,
      offerId: otherShopOfferId,
    });

    const initial = await request(app)
      .get("/api/shop/customers")
      .query({ limit: 1 })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.data.items).toHaveLength(1);
    expect(initial.body.data.summary).toEqual({ total: 2, active: 2, inactive: 0 });

    const verified = await generateAndVerify(customerToken, shop.token, shopOfferId);
    expect(verified.status).toBe(200);
    const award = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "shop-customer-status-award")
      .send({ scanTicket: verified.body.data.scanTicket, offerId: shopOfferId, confirmed: true });
    expect(award.status).toBe(200);
    const reward = await Reward.findOne({ customerId: customer!._id, shopId: shop.id, status: "available" });
    expect(reward).not.toBeNull();

    const pendingRedemption = await generateAndVerify(customerToken, shop.token, shopOfferId);
    expect(pendingRedemption.status).toBe(200);
    const deactivate = await request(app)
      .put(`/api/shop/customers/${customer!._id}/status`)
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ status: "inactive" });
    expect(deactivate.status).toBe(200);

    expect(await ShopCustomer.countDocuments({ shopId: shop.id, customerId: customer!._id, status: "inactive" })).toBe(1);
    expect(await LoyaltyCard.countDocuments({ shopId: shop.id, customerId: customer!._id })).toBe(1);
    expect(await LoyaltyTransaction.countDocuments({ shopId: shop.id, customerId: customer!._id })).toBe(1);
    expect(await Reward.countDocuments({ shopId: shop.id, customerId: customer!._id, status: "available" })).toBe(1);

    const summary = await request(app)
      .get("/api/shop/customers")
      .query({ limit: 1 })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(summary.body.data.summary).toEqual({ total: 2, active: 1, inactive: 1 });

    const inactiveSearch = await request(app)
      .get("/api/shop/customers")
      .query({ status: "inactive", search: "9876500081" })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(inactiveSearch.body.data.total).toBe(1);
    expect(inactiveSearch.body.data.items[0]).toMatchObject({ status: "inactive", mobile: "9876500081" });

    const allStatusSearch = await request(app)
      .get("/api/shop/customers")
      .query({ search: "9876500081" })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(allStatusSearch.body.data.total).toBe(1);
    expect(allStatusSearch.body.data.items[0]).toMatchObject({ status: "inactive", mobile: "9876500081" });

    const activeSearch = await request(app)
      .get("/api/shop/customers")
      .query({ status: "active", search: "9876500082" })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(activeSearch.body.data.total).toBe(1);
    expect(activeSearch.body.data.items[0]).toMatchObject({ status: "active", mobile: "9876500082" });

    const blockedAward = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "shop-customer-status-blocked-award")
      .send({ scanTicket: pendingRedemption.body.data.scanTicket, offerId: shopOfferId, confirmed: true });
    expect(blockedAward.status).toBe(403);

    const blockedRedemption = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "shop-customer-status-blocked-redemption")
      .send({ scanTicket: pendingRedemption.body.data.scanTicket, rewardId: String(reward!._id), confirmed: true });
    expect(blockedRedemption.status).toBe(403);

    const inactiveQr = await generateAndVerify(customerToken, shop.token, shopOfferId);
    expect(inactiveQr.status).toBe(403);

    const crossShopStatus = await request(app)
      .put(`/api/shop/customers/${otherCustomer!._id}/status`)
      .set("Authorization", `Bearer ${otherShop.token}`)
      .send({ status: "inactive" });
    expect(crossShopStatus.status).toBe(404);

    const otherShopCustomers = await request(app)
      .get("/api/shop/customers")
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(otherShopCustomers.body.data.summary).toEqual({ total: 1, active: 1, inactive: 0 });
    const otherShopQr = await generateAndVerify(customerToken, otherShop.token, otherShopOfferId);
    expect(otherShopQr.status).toBe(200);

    const reactivate = await request(app)
      .put(`/api/shop/customers/${customer!._id}/status`)
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ status: "active" });
    expect(reactivate.status).toBe(200);
    const reactivatedSummary = await request(app)
      .get("/api/shop/customers")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(reactivatedSummary.body.data.summary).toEqual({ total: 2, active: 2, inactive: 0 });
  });
});
