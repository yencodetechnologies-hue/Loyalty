import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { Notification } from "../src/models/Notification";
import { Offer } from "../src/models/Offer";
import { Reward } from "../src/models/Reward";
import { RewardRedemption } from "../src/models/RewardRedemption";
import { Shop } from "../src/models/Shop";
import { ShopStaff } from "../src/models/ShopStaff";
import { ShopSubscription } from "../src/models/ShopSubscription";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.OTP_DEV_ECHO = "true";
process.env.STAMP_DUPLICATE_WINDOW_SECONDS = "0";
process.env.JWT_ACCESS_SECRET = "shop-settings-test-access-secret";
process.env.JWT_REFRESH_SECRET = "shop-settings-test-refresh-secret";
process.env.QR_SECRET = "shop-settings-test-qr-secret";
process.env.ADMIN_EMAIL = "shop-settings-admin@gmail.com";
process.env.ADMIN_PASSWORD = "ShopSettings@12345";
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
  const email = `shop-settings-owner-${suffix}@shop.local`;
  const created = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Settings Shop ${suffix}`,
      ownerName: `Settings Owner ${suffix}`,
      mobile: `93000000${suffix}`,
      email,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Settings integration test shop",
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
    token: login.body.data.accessToken as string,
    ownerId: owner!._id,
  };
}

async function grantStaffManagement(shop: { id: string; ownerId: Types.ObjectId }) {
  await ShopSubscription.create({
    shopId: shop.id,
    ownerId: shop.ownerId,
    planId: new Types.ObjectId(),
    planName: "Settings staff test plan",
    amountMonthly: 0,
    currency: "INR",
    entitlements: ["staff_management"],
    gateway: "admin",
    status: "active",
  });
}

async function createOffer(shopToken: string, title: string) {
  const response = await request(app)
    .post("/api/shop/offers")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({
      title,
      description: "Settings workflow test offer",
      rewardType: "stamps",
      requiredStamps: 1,
      rewardDescription: "A test reward",
      rewardQuantity: 1,
      startDate: new Date(Date.now() - 60_000).toISOString(),
      expiryDate: new Date(Date.now() + 86_400_000).toISOString(),
      terms: "",
      status: "active",
      repeatable: true,
    });
  expect(response.status).toBe(201);
  return response.body.data._id as string;
}

async function registerCustomer(mobile: string) {
  const registered = await request(app).post("/api/auth/customer/register").send({
    fullName: `Settings Customer ${mobile.slice(-4)}`,
    mobile,
  });
  expect(registered.status).toBe(201);
  const sent = await request(app).post("/api/auth/customer/send-otp").send({
    mobile,
    purpose: "login",
  });
  expect(sent.status).toBe(200);
  const verified = await request(app).post("/api/auth/customer/verify-otp").send({
    mobile,
    otp: sent.body.data.devOtp,
    purpose: "login",
  });
  expect(verified.status).toBe(200);
  return verified.body.data.accessToken as string;
}

async function verifyCustomerQr(customerToken: string, shopToken: string, offerId: string) {
  const generated = await request(app)
    .post("/api/qr/generate")
    .set("Authorization", `Bearer ${customerToken}`)
    .send({ offerId });
  expect(generated.status).toBe(200);
  const verified = await request(app)
    .post("/api/qr/verify")
    .set("Authorization", `Bearer ${shopToken}`)
    .send({ token: generated.body.data.token });
  return { generated, verified };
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

describe("shop settings and operations", () => {
  it("persists partial settings per authenticated shop, validates values, and rotates only that shop code", async () => {
    const adminToken = await loginAdmin();
    const shopA = await createShop(adminToken, "31");
    const shopB = await createShop(adminToken, "32");

    const initial = await request(app)
      .get("/api/shop/settings")
      .set("Authorization", `Bearer ${shopA.token}`);
    expect(initial.status).toBe(200);
    const oldShopCode = initial.body.data.shopCode as string;

    const updated = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({
        shopId: shopB.id,
        settings: {
          notifications: { newCustomer: false, dailySummary: true },
          loyalty: {
            requirePurchaseConfirmation: false,
            allowRewardRedemption: false,
            showRewardDetailsToStaff: false,
            autoResetAfterRedemption: true,
            minimumPurchaseAmount: 25,
          },
          qr: { tokenValidityMinutes: 10 },
        },
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.settings).toMatchObject({
      notifications: { newCustomer: false, dailySummary: true },
      loyalty: {
        requirePurchaseConfirmation: false,
        allowRewardRedemption: false,
        showRewardDetailsToStaff: false,
        autoResetAfterRedemption: true,
        minimumPurchaseAmount: 25,
      },
      qr: { tokenValidityMinutes: 10 },
    });

    const openingHours = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({ openingHours: [{ day: "Monday", open: "10:00", close: "20:00", closed: false }] });
    expect(openingHours.status).toBe(200);
    expect(openingHours.body.data.settings.loyalty.minimumPurchaseAmount).toBe(25);

    const invalid = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({ settings: { qr: { tokenValidityMinutes: 0 } } });
    expect(invalid.status).toBe(400);

    const otherShop = await request(app)
      .get("/api/shop/settings")
      .set("Authorization", `Bearer ${shopB.token}`);
    expect(otherShop.status).toBe(200);
    expect(otherShop.body.data.settings.loyalty.minimumPurchaseAmount).toBe(0);
    expect((await Shop.findById(shopB.id))?.settings.loyalty.allowRewardRedemption).toBe(true);

    const regenerated = await request(app)
      .post("/api/shop/settings/qr/regenerate")
      .set("Authorization", `Bearer ${shopA.token}`);
    expect(regenerated.status).toBe(200);
    expect(regenerated.body.data.shopCode).not.toBe(oldShopCode);
    expect((await Shop.findById(shopA.id))?.shopCode).toBe(regenerated.body.data.shopCode);
    expect((await Shop.findById(shopB.id))?.shopCode).toBe(otherShop.body.data.shopCode);
  });

  it("enforces persisted confirmation, purchase minimum, staff-visible details, redemption and reset preferences", async () => {
    const adminToken = await loginAdmin();
    const shop = await createShop(adminToken, "33");
    const offerId = await createOffer(shop.token, "Settings workflow reward");
    const customerToken = await registerCustomer("9876500033");

    const settings = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({
        settings: {
          notifications: { newCustomer: false },
          loyalty: {
            requirePurchaseConfirmation: true,
            allowRewardRedemption: true,
            showRewardDetailsToStaff: false,
            autoResetAfterRedemption: false,
            minimumPurchaseAmount: 50,
          },
          qr: { tokenValidityMinutes: 1 },
        },
      });
    expect(settings.status).toBe(200);

    const { generated, verified } = await verifyCustomerQr(customerToken, shop.token, offerId);
    expect(generated.body.data.expiresIn).toBe(60);
    expect(verified.status).toBe(200);
    expect(verified.body.data.offers[0].rewardDescription).toBe("");

    const missingConfirmation = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", `settings-confirm-${++idempotency}`)
      .send({
        scanTicket: verified.body.data.scanTicket,
        offerId,
        confirmed: false,
        purchaseAmount: 50,
      });
    expect(missingConfirmation.status).toBe(400);

    const belowMinimumQr = await verifyCustomerQr(customerToken, shop.token, offerId);
    expect(belowMinimumQr.verified.status).toBe(200);
    const belowMinimum = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", `settings-minimum-${++idempotency}`)
      .send({
        scanTicket: belowMinimumQr.verified.body.data.scanTicket,
        offerId,
        confirmed: true,
        purchaseAmount: 49,
      });
    expect(belowMinimum.status).toBe(400);

    const optionalConfirmation = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { loyalty: { requirePurchaseConfirmation: false } } });
    expect(optionalConfirmation.status).toBe(200);
    const validQr = await verifyCustomerQr(customerToken, shop.token, offerId);
    expect(validQr.verified.status).toBe(200);
    const award = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", `settings-award-${++idempotency}`)
      .send({
        scanTicket: validQr.verified.body.data.scanTicket,
        offerId,
        confirmed: false,
        purchaseAmount: 50,
      });
    expect(award.status).toBe(200);
    expect(await Notification.countDocuments({ shopId: shop.id, userId: shop.ownerId, type: "new_customer" })).toBe(0);

    const reward = await Reward.findOne({ shopId: shop.id, offerId, status: "available" });
    expect(reward).not.toBeNull();
    const disabled = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { loyalty: { allowRewardRedemption: false } } });
    expect(disabled.status).toBe(200);
    const blockedQr = await verifyCustomerQr(customerToken, shop.token, offerId);
    expect(blockedQr.verified.status).toBe(200);
    const blockedRedemption = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", `settings-block-redeem-${++idempotency}`)
      .send({
        scanTicket: blockedQr.verified.body.data.scanTicket,
        rewardId: String(reward!._id),
        confirmed: true,
      });
    expect(blockedRedemption.status).toBe(403);

    const enabled = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { loyalty: { allowRewardRedemption: true } } });
    expect(enabled.status).toBe(200);
    const redeemQr = await verifyCustomerQr(customerToken, shop.token, offerId);
    const redeemed = await request(app)
      .post("/api/loyalty/redeem-reward")
      .set("Authorization", `Bearer ${shop.token}`)
      .set("Idempotency-Key", `settings-redeem-${++idempotency}`)
      .send({
        scanTicket: redeemQr.verified.body.data.scanTicket,
        rewardId: String(reward!._id),
        confirmed: true,
      });
    expect(redeemed.status).toBe(200);
    expect(redeemed.body.data.card).toMatchObject({ currentStamps: 1, cycle: 1, status: "completed" });
    expect(await LoyaltyCard.countDocuments({ shopId: shop.id, offerId, status: "completed" })).toBe(1);
    expect(await RewardRedemption.countDocuments({ shopId: shop.id })).toBe(1);
    expect(await Notification.countDocuments({ shopId: shop.id, userId: shop.ownerId, type: "reward_redeemed" })).toBe(1);
  });

  it("limits staff by shop, role permissions, active status, and persisted account lifecycle", async () => {
    const adminToken = await loginAdmin();
    const shopA = await createShop(adminToken, "34");
    const shopB = await createShop(adminToken, "35");
    await grantStaffManagement(shopA);
    await grantStaffManagement(shopB);

    const created = await request(app)
      .post("/api/shop/staff")
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({
        name: "Settings Cashier",
        mobile: "9876500034",
        email: "settings-cashier@shop.local",
        password: "Cashier@12345",
        staffRole: "custom",
        permissions: ["scan"],
      });
    expect(created.status).toBe(201);
    const staffId = created.body.data._id as string;
    const staff = await ShopStaff.findById(staffId);
    expect(staff).toMatchObject({ shopId: new Types.ObjectId(shopA.id), staffRole: "custom", permissions: ["scan"] });

    const crossShopEdit = await request(app)
      .put(`/api/shop/staff/${staffId}`)
      .set("Authorization", `Bearer ${shopB.token}`)
      .send({ status: "inactive" });
    expect(crossShopEdit.status).toBe(404);

    const staffLogin = await request(app).post("/api/auth/shop/login").send({
      identifier: "settings-cashier@shop.local",
      password: "Cashier@12345",
    });
    expect(staffLogin.status).toBe(200);
    const offerId = await createOffer(shopA.token, "Staff permission test reward");
    const customerToken = await registerCustomer("9876500035");
    const firstQr = await verifyCustomerQr(customerToken, staffLogin.body.data.accessToken, offerId);
    expect(firstQr.verified.status).toBe(200);
    const deniedAward = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${staffLogin.body.data.accessToken}`)
      .set("Idempotency-Key", `settings-staff-deny-${++idempotency}`)
      .send({
        scanTicket: firstQr.verified.body.data.scanTicket,
        offerId,
        confirmed: true,
      });
    expect(deniedAward.status).toBe(403);

    const manager = await request(app)
      .put(`/api/shop/staff/${staffId}`)
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({ staffRole: "manager" });
    expect(manager.status).toBe(200);
    expect(manager.body.data).toMatchObject({
      staffRole: "manager",
      permissions: expect.arrayContaining(["scan", "add_stamps", "redeem", "manage_offers"]),
    });
    const secondQr = await verifyCustomerQr(customerToken, staffLogin.body.data.accessToken, offerId);
    const allowedAward = await request(app)
      .post("/api/loyalty/award-stamp")
      .set("Authorization", `Bearer ${staffLogin.body.data.accessToken}`)
      .set("Idempotency-Key", `settings-staff-allow-${++idempotency}`)
      .send({
        scanTicket: secondQr.verified.body.data.scanTicket,
        offerId,
        confirmed: true,
      });
    expect(allowedAward.status).toBe(200);

    const deactivated = await request(app)
      .put(`/api/shop/staff/${staffId}`)
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({ status: "inactive" });
    expect(deactivated.status).toBe(200);
    expect((await ShopStaff.findById(staffId))?.status).toBe("inactive");
    const inactiveLogin = await request(app).post("/api/auth/shop/login").send({
      identifier: "settings-cashier@shop.local",
      password: "Cashier@12345",
    });
    expect(inactiveLogin.status).toBe(401);

    const reactivated = await request(app)
      .put(`/api/shop/staff/${staffId}`)
      .set("Authorization", `Bearer ${shopA.token}`)
      .send({ status: "active", name: "Updated Settings Manager" });
    expect(reactivated.status).toBe(200);
    expect(reactivated.body.data.userId.name).toBe("Updated Settings Manager");

    const removed = await request(app)
      .delete(`/api/shop/staff/${staffId}`)
      .set("Authorization", `Bearer ${shopA.token}`);
    expect(removed.status).toBe(200);
    expect(await ShopStaff.findById(staffId)).toBeNull();
    expect((await User.findOne({ email: "settings-cashier@shop.local" }))?.status).toBe("inactive");
  });

  it("honors notification preferences, hides disabled categories, and creates daily summaries", async () => {
    const shop = await createShop(await loginAdmin(), "36");
    const { notifyShopOwner } = await import("../src/services/notifications");
    const { runMaintenance } = await import("../src/jobs/maintenance");
    const preferences = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop.token}`)
      .send({ settings: { notifications: { newCustomer: false, dailySummary: true } } });
    expect(preferences.status).toBe(200);

    const suppressed = await notifyShopOwner({
      shopId: shop.id,
      preference: "newCustomer",
      type: "new_customer",
      title: "New customer",
      body: "This event is disabled.",
    });
    expect(suppressed).toBeNull();

    await Notification.create([
      {
        userId: shop.ownerId,
        shopId: shop.id,
        type: "new_customer",
        title: "Previously generated disabled notification",
        body: "Should no longer be visible.",
      },
      {
        userId: shop.ownerId,
        shopId: shop.id,
        type: "reward_redeemed",
        title: "Reward redeemed",
        body: "Enabled category.",
      },
    ]);

    const visible = await request(app)
      .get("/api/shop/notifications")
      .set("Authorization", `Bearer ${shop.token}`)
      .query({ limit: 20 });
    expect(visible.status).toBe(200);
    expect(visible.body.data.items.map((item: { type: string }) => item.type)).toEqual(["reward_redeemed"]);
    expect(visible.body.data.unreadCount).toBe(1);

    await runMaintenance();
    expect(await Notification.countDocuments({ shopId: shop.id, type: "daily_summary" })).toBe(1);
    const updated = await request(app)
      .get("/api/shop/notifications")
      .set("Authorization", `Bearer ${shop.token}`)
      .query({ limit: 20 });
    expect(updated.body.data.items.map((item: { type: string }) => item.type)).toContain("daily_summary");
  });
});
