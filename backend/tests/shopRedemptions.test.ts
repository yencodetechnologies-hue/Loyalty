import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { Reward } from "../src/models/Reward";
import { RewardRedemption } from "../src/models/RewardRedemption";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "shop-redemption-test-access-secret";
process.env.JWT_REFRESH_SECRET = "shop-redemption-test-refresh-secret";
process.env.QR_SECRET = "shop-redemption-test-qr-secret";
process.env.ADMIN_EMAIL = "shop-redemption-admin@gmail.com";
process.env.ADMIN_PASSWORD = "ShopRedemption@12345";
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
  const email = `shop-redemption-owner-${suffix}@shop.local`;
  const response = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Redemption Shop ${suffix}`,
      ownerName: `Redemption Owner ${suffix}`,
      mobile: `92000000${suffix}`,
      email,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Redemption summary test shop",
      status: "active",
    });
  expect(response.status).toBe(201);

  const login = await request(app).post("/api/auth/shop/login").send({
    identifier: email,
    password: "Shop@12345",
  });
  expect(login.status).toBe(200);

  const owner = await User.findOne({ email });
  expect(owner).not.toBeNull();
  return {
    id: response.body.data.shop._id as string,
    token: login.body.data.accessToken as string,
    ownerId: owner!._id,
  };
}

async function createOffer(shopToken: string, title: string) {
  const response = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title,
      description: "Redemption summary test offer",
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

async function createCustomer(name: string, mobile: string) {
  return User.create({ name, mobile, role: "customer", status: "active" });
}

async function addRedemption(
  customerId: Types.ObjectId,
  shopId: string,
  offerId: string,
  actorId: Types.ObjectId,
  redeemedAt: string,
  suffix: string,
  rewardId?: Types.ObjectId
) {
  return RewardRedemption.create({
    rewardId: rewardId ?? new Types.ObjectId(),
    customerId,
    shopId,
    offerId,
    actorId,
    transactionId: `redemption-${suffix}`,
    redeemedAt: new Date(redeemedAt),
  });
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

describe("shop redemption summaries", () => {
  it("counts distinct customers and repeat redemptions from all shop records in the selected range", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "91");
    const otherShop = await createShop(adminToken, "92");
    const offerOne = await createOffer(shop.token, "Redemption Offer One");
    const offerTwo = await createOffer(shop.token, "Redemption Offer Two");
    const otherOffer = await createOffer(otherShop.token, "Other Shop Offer");
    const customerOne = await createCustomer("Repeat Customer", "9876500091");
    const customerTwo = await createCustomer("Single Customer", "9876500092");
    const customerThree = await createCustomer("Outside Customer", "9876500093");
    const card = await LoyaltyCard.create({
      customerId: customerOne._id,
      shopId: shop.id,
      offerId: offerTwo,
    });
    const reward = await Reward.create({
      customerId: customerOne._id,
      shopId: shop.id,
      offerId: offerTwo,
      cardId: card._id,
      cycle: 1,
      title: "Free Drink",
      description: "Redeemed test reward",
      quantity: 1,
      status: "redeemed",
      unlockedAt: new Date("2026-10-30T00:00:00.000Z"),
      redeemedAt: new Date("2026-10-31T23:59:59.999Z"),
    });

    await Promise.all([
      addRedemption(customerOne._id, shop.id, offerOne, shop.ownerId, "2026-10-01T00:00:00.000Z", "1"),
      addRedemption(customerOne._id, shop.id, offerOne, shop.ownerId, "2026-10-15T12:00:00.000Z", "2"),
      addRedemption(customerOne._id, shop.id, offerTwo, shop.ownerId, "2026-10-31T23:59:59.999Z", "3", reward._id),
      addRedemption(customerTwo._id, shop.id, offerTwo, shop.ownerId, "2026-10-20T12:00:00.000Z", "4"),
      addRedemption(customerOne._id, shop.id, offerOne, shop.ownerId, "2026-09-30T23:59:59.999Z", "5"),
      addRedemption(customerThree._id, shop.id, offerTwo, shop.ownerId, "2026-11-01T00:00:00.000Z", "6"),
      addRedemption(customerThree._id, shop.id, offerOne, shop.ownerId, "2026-11-02T00:00:00.000Z", "7"),
      addRedemption(customerOne._id, otherShop.id, otherOffer, otherShop.ownerId, "2026-10-03T12:00:00.000Z", "8"),
      addRedemption(customerOne._id, otherShop.id, otherOffer, otherShop.ownerId, "2026-10-04T12:00:00.000Z", "9"),
    ]);

    const selectedRange = await request(app)
      .get("/api/shop/redemptions")
      .query({
        from: "2026-10-01T00:00:00.000Z",
        to: "2026-10-31T23:59:59.999Z",
        limit: 1,
        includeSummary: "true",
      })
      .set("Authorization", `Bearer ${shop.token}`);

    expect(selectedRange.status).toBe(200);
    expect(selectedRange.body.data.items).toHaveLength(1);
    expect(selectedRange.body.data.total).toBe(4);
    expect(selectedRange.body.data.summary).toEqual({
      total: 4,
      customers: 2,
      offers: 2,
      repeatRedemptions: 2,
    });
    expect(selectedRange.body.data.items[0]).toMatchObject({
      customerId: { name: "Repeat Customer", mobile: "9876500091" },
      offerId: { title: "Redemption Offer Two" },
      rewardId: { title: "Free Drink", description: "Redeemed test reward", quantity: 1, status: "redeemed" },
      shopId: { name: "Redemption Shop 91" },
      actorId: { name: "Redemption Owner 91" },
    });

    const allTime = await request(app)
      .get("/api/shop/redemptions")
      .query({ includeSummary: "true" })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(allTime.body.data.summary).toEqual({
      total: 7,
      customers: 3,
      offers: 2,
      repeatRedemptions: 4,
    });

    const otherShopRange = await request(app)
      .get("/api/shop/redemptions")
      .query({ from: "2026-10-01T00:00:00.000Z", to: "2026-10-31T23:59:59.999Z", includeSummary: "true" })
      .set("Authorization", `Bearer ${otherShop.token}`);
    expect(otherShopRange.body.data.summary).toEqual({
      total: 2,
      customers: 1,
      offers: 1,
      repeatRedemptions: 1,
    });

    const invalidRange = await request(app)
      .get("/api/shop/redemptions")
      .query({ from: "2026-11-01T00:00:00.000Z" })
      .set("Authorization", `Bearer ${shop.token}`);
    expect(invalidRange.status).toBe(400);
  });
});
