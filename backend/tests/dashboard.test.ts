import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { LoyaltyTransaction } from "../src/models/LoyaltyTransaction";
import { Offer } from "../src/models/Offer";
import { RewardRedemption } from "../src/models/RewardRedemption";

process.env.NODE_ENV = "test";
process.env.OTP_DEV_ECHO = "true";
process.env.STAMP_DUPLICATE_WINDOW_SECONDS = "0";
process.env.JWT_ACCESS_SECRET = "dashboard-test-access-secret";
process.env.JWT_REFRESH_SECRET = "dashboard-test-refresh-secret";
process.env.QR_SECRET = "dashboard-test-qr-secret";
process.env.ADMIN_EMAIL = "dashboard-admin@gmail.com";
process.env.ADMIN_PASSWORD = "Dashboard@12345";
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
      name: `Dashboard Shop ${suffix}`,
      ownerName: `Dashboard Owner ${suffix}`,
      mobile: `92000000${suffix}`,
      email: `dashboard-owner-${suffix}@shop.local`,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Dashboard test shop",
      status: "active",
    });
  expect(response.status).toBe(201);
  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: `dashboard-owner-${suffix}@shop.local`,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);
  return {
    id: response.body.data.shop._id as string,
    token: login.body.data.accessToken as string,
  };
}

async function createOffer(shopToken: string) {
  const response = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title: "One Visit Reward",
      description: "One visit unlocks a reward",
      rewardType: "stamps",
      requiredStamps: 1,
      rewardDescription: "Free drink",
      rewardQuantity: 1,
      startDate: new Date(Date.now() - 60_000).toISOString(),
      expiryDate: new Date(Date.now() + 86_400_000).toISOString(),
      terms: "One stamp per visit",
      status: "active",
      repeatable: true,
    });
  expect(response.status).toBe(201);
  return response.body.data._id as string;
}

async function registerCustomer(mobile: string) {
  const registered = await request(app).post("/api/auth/customer/register").send({
    fullName: "Dashboard Customer",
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

async function scanAndAward(customerToken: string, shopToken: string, offerId: string, key: string) {
  const qr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customerToken}`).send({});
  expect(qr.status).toBe(200);
  const verified = await request(app)
    .post("/api/qr/verify")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({ token: qr.body.data.token });
  expect(verified.status).toBe(200);
  return request(app)
    .post("/api/loyalty/award-stamp")
    .set("Authorization", `Bearer ${shopToken}`)
    .set("Idempotency-Key", key)
    .send({ scanTicket: verified.body.data.scanTicket, offerId, confirmed: true });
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

describe("shop dashboard data", () => {
  it("returns live shop-scoped counts, dated activity, recent events, and excludes expired offers", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "71");
    const otherShop = await createShop(adminToken, "72");
    const offerId = await createOffer(shop.token);
    const customerToken = await registerCustomer("9876500071");

    const award = await scanAndAward(customerToken, shop.token, offerId, "dashboard-award-1");
    expect(award.status).toBe(200);

    const initial = await request(app)
      .get("/api/shop/dashboard?period=week")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(initial.status).toBe(200);
    expect(initial.body.data.totalCustomers).toBe(
      (await LoyaltyCard.distinct("customerId", { shopId: shop.id })).length
    );
    expect(initial.body.data.activeOffers).toBe(
      await Offer.countDocuments({
        shopId: shop.id,
        status: "active",
        startDate: { $lte: new Date() },
        expiryDate: { $gte: new Date() },
      })
    );
    expect(initial.body.data.totalTransactions).toBe(
      await LoyaltyTransaction.countDocuments({ shopId: shop.id, status: "completed" })
    );
    expect(initial.body.data.rewardsRedeemed).toBe(
      await RewardRedemption.countDocuments({ shopId: shop.id })
    );
    const today = new Date().toISOString().slice(0, 10);
    expect(initial.body.data.activity).toEqual(
      expect.arrayContaining([expect.objectContaining({ date: today, count: 1 })])
    );
    expect(initial.body.data.activity.every((item: { date: string }) => /^\d{4}-\d{2}-\d{2}$/.test(item.date))).toBe(true);
    for (const period of ["today", "month", "3months", "6months", "year"]) {
      const ranged = await request(app)
        .get(`/api/shop/dashboard?period=${period}`)
        .set("Authorization", `Bearer ${shop.token}`);
      expect(ranged.status).toBe(200);
      expect(ranged.body.data.period).toBe(period);
      expect(ranged.body.data.activity).toEqual(
        expect.arrayContaining([expect.objectContaining({ date: today, count: 1 })])
      );
    }

    const rewards = await request(app).get("/api/loyalty/my-rewards").set("Authorization", `Bearer ${customerToken}`);
    expect(rewards.status).toBe(200);
    const rewardId = rewards.body.data[0]._id as string;
    const qr = await request(app).post("/api/qr/generate").set("Authorization", `Bearer ${customerToken}`).send({});
    const verified = await request(app)
      .post("/api/qr/verify")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ token: qr.body.data.token });
    expect(verified.status).toBe(200);
    const redeemed = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", "dashboard-redeem-1")
      .send({ scanTicket: verified.body.data.scanTicket, rewardId, confirmed: true });
    expect(redeemed.status).toBe(200);

    const afterRedemption = await request(app)
      .get("/api/shop/dashboard?period=week")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(afterRedemption.body.data.totalTransactions).toBe(
      await LoyaltyTransaction.countDocuments({ shopId: shop.id, status: "completed" })
    );
    expect(afterRedemption.body.data.rewardsRedeemed).toBe(
      await RewardRedemption.countDocuments({ shopId: shop.id })
    );
    expect(afterRedemption.body.data.rewardsRedeemed).toBe(1);
    expect(afterRedemption.body.data.recent).toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: "reward_redeemed", createdAt: expect.any(String) })])
    );

    await Offer.updateOne({ _id: offerId, shopId: shop.id }, { $set: { expiryDate: new Date(Date.now() - 1000) } });
    const expiredOfferDashboard = await request(app)
      .get("/api/shop/dashboard")
      .set("Authorization", `Bearer ${shop.token}`);
    expect(expiredOfferDashboard.body.data.activeOffers).toBe(0);

    const isolatedDashboard = await request(app)
      .get("/api/shop/dashboard")
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(isolatedDashboard.body.data.totalCustomers).toBe(0);
    expect(isolatedDashboard.body.data.activeOffers).toBe(0);
    expect(isolatedDashboard.body.data.totalTransactions).toBe(0);
    expect(isolatedDashboard.body.data.rewardsRedeemed).toBe(0);
  }, 60_000);
});
