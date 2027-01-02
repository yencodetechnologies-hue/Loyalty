import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { LoyaltyTransaction } from "../src/models/LoyaltyTransaction";
import { Offer } from "../src/models/Offer";
import { Reward } from "../src/models/Reward";
import { RewardRedemption } from "../src/models/RewardRedemption";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.OTP_DEV_ECHO = "true";
process.env.STAMP_DUPLICATE_WINDOW_SECONDS = "0";
process.env.JWT_ACCESS_SECRET = "shop-cycle-test-access-secret";
process.env.JWT_REFRESH_SECRET = "shop-cycle-test-refresh-secret";
process.env.QR_SECRET = "shop-cycle-test-qr-secret";
process.env.ADMIN_EMAIL = "shop-cycle-admin@gmail.com";
process.env.ADMIN_PASSWORD = "ShopCycle@12345";
process.env.SEED_DEMO = "false";

let repl: MongoMemoryReplSet;
let app: import("express").Express;
let idempotency = 0;

async function loginAdmin() {
  const response = await request(app).post("/api/auth/admin/login").send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}

async function createShop(adminToken: string, suffix: string) {
  const email = `shop-cycle-owner-${suffix}@shop.local`;
  const response = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Cycle Shop ${suffix}`,
      ownerName: `Cycle Owner ${suffix}`,
      mobile: `92000000${suffix}`,
      email,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Cycle audit test shop",
      status: "active",
    });
  expect(response.status).toBe(201);
  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: email,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);
  return { id: response.body.data.shop._id as string, token: login.body.data.accessToken as string };
}

async function createOffer(
  shopToken: string,
  title: string,
  rules: { requiredStamps: number; rewardType?: "stamps" | "spend"; spendThreshold?: number; repeatable: boolean }
) {
  const response = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title,
      description: "Cycle audit test offer",
      rewardType: rules.rewardType ?? "stamps",
      requiredStamps: rules.requiredStamps,
      spendThreshold: rules.spendThreshold ?? 0,
      rewardDescription: "Free drink",
      rewardQuantity: 1,
      startDate: new Date(Date.now() - 60_000).toISOString(),
      expiryDate: new Date(Date.now() + 86_400_000).toISOString(),
      terms: "Test terms",
      status: "active",
      repeatable: rules.repeatable,
    });
  expect(response.status).toBe(201);
  return response.body.data._id as string;
}

async function registerCustomer(mobile: string) {
  const registered = await request(app).post("/api/auth/customer/register").send({
    fullName: `Cycle Customer ${mobile.slice(-4)}`,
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
  expect(verified.status).toBe(200);
  return verified.body.data.scanTicket as string;
}

async function award(
  customerToken: string,
  shopToken: string,
  offerId: string,
  purchaseAmount?: number
) {
  const scanTicket = await generateAndVerify(customerToken, shopToken, offerId);
  return request(app)
    .post("/api/loyalty/award-stamp")
    .set("Authorization", `Bearer ${shopToken}`)
    .set("Idempotency-Key", `shop-cycle-award-${++idempotency}`)
    .send({ scanTicket, offerId, confirmed: true, purchaseAmount });
}

async function redeem(customerToken: string, shopToken: string, offerId: string, customerId: string, shopId: string) {
  const reward = await Reward.findOne({ customerId, shopId, offerId, status: "available" });
  expect(reward).not.toBeNull();
  const scanTicket = await generateAndVerify(customerToken, shopToken, offerId);
  return request(app)
    .post("/api/loyalty/redeem-reward")
    .set("Authorization", `Bearer ${shopToken}`)
    .set("Idempotency-Key", `shop-cycle-redeem-${++idempotency}`)
    .send({ scanTicket, rewardId: String(reward!._id), confirmed: true });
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

describe("shop loyalty cycle and redemption calculations", () => {
  it("increments cycles only after repeatable redemptions and summarizes complete shop records", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "93");
    const otherShop = await createShop(adminToken, "94");
    const settings = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { loyalty: { autoResetAfterRedemption: true } } });
    expect(settings.status).toBe(200);
    const repeatOffer = await createOffer(shop.token, "Repeat Stamp Reward", { requiredStamps: 2, repeatable: true });
    const finalOffer = await createOffer(shop.token, "Final Stamp Reward", { requiredStamps: 1, repeatable: false });
    const spendOffer = await createOffer(shop.token, "Repeat Spend Reward", {
      requiredStamps: 1,
      rewardType: "spend",
      spendThreshold: 100,
      repeatable: true,
    });
    const repeatCustomerToken = await registerCustomer("9876500093");
    const finalCustomerToken = await registerCustomer("9876500094");
    const spendCustomerToken = await registerCustomer("9876500095");
    const repeatCustomer = await User.findOne({ mobile: "9876500093" });
    const finalCustomer = await User.findOne({ mobile: "9876500094" });
    const spendCustomer = await User.findOne({ mobile: "9876500095" });
    expect(repeatCustomer && finalCustomer && spendCustomer).toBeTruthy();

    expect((await award(repeatCustomerToken, shop.token, repeatOffer)).status).toBe(200);
    let repeatCard = await LoyaltyCard.findOne({ customerId: repeatCustomer!._id, shopId: shop.id, offerId: repeatOffer });
    expect(repeatCard).toMatchObject({ currentStamps: 1, cycle: 1, lifetimeStamps: 1 });
    expect(await Reward.countDocuments({ cardId: repeatCard!._id, status: "available" })).toBe(0);

    expect((await award(repeatCustomerToken, shop.token, repeatOffer)).status).toBe(200);
    repeatCard = await LoyaltyCard.findOne({ customerId: repeatCustomer!._id, shopId: shop.id, offerId: repeatOffer });
    expect(repeatCard).toMatchObject({ currentStamps: 2, cycle: 1, lifetimeStamps: 2 });
    expect(await Reward.countDocuments({ cardId: repeatCard!._id, cycle: 1, status: "available" })).toBe(1);

    expect((await redeem(repeatCustomerToken, shop.token, repeatOffer, String(repeatCustomer!._id), shop.id)).status).toBe(200);
    repeatCard = await LoyaltyCard.findOne({ customerId: repeatCustomer!._id, shopId: shop.id, offerId: repeatOffer });
    expect(repeatCard).toMatchObject({ currentStamps: 0, cycle: 2, status: "active" });
    expect(await RewardRedemption.countDocuments({ shopId: shop.id, customerId: repeatCustomer!._id })).toBe(1);

    expect((await award(repeatCustomerToken, shop.token, repeatOffer)).status).toBe(200);
    expect((await award(repeatCustomerToken, shop.token, repeatOffer)).status).toBe(200);
    expect((await redeem(repeatCustomerToken, shop.token, repeatOffer, String(repeatCustomer!._id), shop.id)).status).toBe(200);
    repeatCard = await LoyaltyCard.findOne({ customerId: repeatCustomer!._id, shopId: shop.id, offerId: repeatOffer });
    expect(repeatCard).toMatchObject({ currentStamps: 0, cycle: 3, status: "active" });

    expect((await award(finalCustomerToken, shop.token, finalOffer)).status).toBe(200);
    const finalReward = await Reward.findOne({ customerId: finalCustomer!._id, shopId: shop.id, offerId: finalOffer });
    expect(finalReward?.cycle).toBe(1);
    expect((await redeem(finalCustomerToken, shop.token, finalOffer, String(finalCustomer!._id), shop.id)).status).toBe(200);
    const finalCard = await LoyaltyCard.findOne({ customerId: finalCustomer!._id, shopId: shop.id, offerId: finalOffer });
    expect(finalCard).toMatchObject({ currentStamps: 1, cycle: 1, status: "completed" });

    expect((await award(spendCustomerToken, shop.token, spendOffer, 60)).status).toBe(200);
    let spendCard = await LoyaltyCard.findOne({ customerId: spendCustomer!._id, shopId: shop.id, offerId: spendOffer });
    expect(spendCard).toMatchObject({ spendProgress: 60, cycle: 1 });
    expect((await award(spendCustomerToken, shop.token, spendOffer, 40)).status).toBe(200);
    expect((await redeem(spendCustomerToken, shop.token, spendOffer, String(spendCustomer!._id), shop.id)).status).toBe(200);
    spendCard = await LoyaltyCard.findOne({ customerId: spendCustomer!._id, shopId: shop.id, offerId: spendOffer });
    expect(spendCard).toMatchObject({ spendProgress: 0, cycle: 2, status: "active" });

    const actualRedemptions = await RewardRedemption.countDocuments({ shopId: shop.id });
    const completedRedemptionTransactions = await LoyaltyTransaction.countDocuments({
      shopId: shop.id,
      type: "redemption",
      status: "completed",
    });
    expect(actualRedemptions).toBe(4);
    expect(completedRedemptionTransactions).toBe(actualRedemptions);
    expect(await Offer.findById(repeatOffer).then((offer) => offer?.redemptionCount)).toBe(2);
    expect(await Offer.findById(finalOffer).then((offer) => offer?.redemptionCount)).toBe(1);

    const extraCustomers = await User.insertMany(Array.from({ length: 101 }, (_, index) => ({
      name: `Cycle Summary Customer ${index}`,
      mobile: `900000${String(index).padStart(4, "0")}`,
      role: "customer",
      status: "active",
    })));
    await LoyaltyCard.insertMany(extraCustomers.map((customer, index) => ({
      customerId: customer._id,
      shopId: shop.id,
      offerId: repeatOffer,
      currentStamps: index % 4,
      cycle: index + 1,
      lifetimeStamps: index + 1,
      status: "active",
    })));

    const cardsSummary = await request(app)
      .get("/api/shop/loyalty-cards")
      .query({ includeSummary: "true", limit: 1 })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(cardsSummary.status).toBe(200);
    expect(cardsSummary.body.data.items).toHaveLength(1);
    expect(cardsSummary.body.data.summary).toEqual({
      totalCards: 104,
      totalStamps: 151,
      averageCycle: 5157 / 104,
    });

    const redemptionSummary = await request(app)
      .get("/api/shop/redemptions")
      .query({ includeSummary: "true", limit: 1 })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(redemptionSummary.body.data.total).toBe(actualRedemptions);
    expect(redemptionSummary.body.data.summary).toEqual({
      total: 4,
      customers: 3,
      offers: 3,
      repeatRedemptions: 1,
    });

    const otherShopCards = await request(app)
      .get("/api/shop/loyalty-cards")
      .query({ includeSummary: "true", limit: 1 })
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(otherShopCards.body.data.summary).toEqual({ totalCards: 0, totalStamps: 0, averageCycle: 0 });
    const otherShopRedemptions = await request(app)
      .get("/api/shop/redemptions")
      .query({ includeSummary: "true", limit: 1 })
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(otherShopRedemptions.body.data.summary).toEqual({
      total: 0,
      customers: 0,
      offers: 0,
      repeatRedemptions: 0,
    });
  });
});
