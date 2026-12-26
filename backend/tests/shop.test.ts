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
process.env.ADMIN_EMAIL = "admin@loyalty.local";
process.env.ADMIN_PASSWORD = "Admin@12345";
process.env.SEED_DEMO = "false";

let repl: MongoMemoryReplSet;
let app: import("express").Express;

async function loginAdmin() {
  const res = await request(app).post("/api/auth/admin/login").send({
    email: "admin@loyalty.local",
    password: "Admin@12345",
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
      mobile: `91000000${suffix}`,
      email: `owner${suffix}@shop.local`,
      password: "Shop@12345",
      category: "Cafe",
      address: "10 Main Road",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Test shop",
      status: "active",
    });

  expect(res.status).toBe(201);
  return res.body.data.shop._id as string;
}

async function loginShop(email: string) {
  const res = await request(app).post("/api/auth/shop/login").send({
    identifier: email,
    password: "Shop@12345",
  });

  expect(res.status).toBe(200);
  return res.body.data.accessToken as string;
}

async function registerCustomer(mobile: string) {
  const sendRes = await request(app)
    .post("/api/auth/customer/send-otp")
    .send({ mobile });

  expect(sendRes.status).toBe(200);

  const otp = sendRes.body.data.devOtp as string;

  const verifyRes = await request(app)
    .post("/api/auth/customer/verify-otp")
    .send({
      mobile,
      otp,
      name: `Customer ${mobile.slice(-4)}`,
    });

  expect(verifyRes.status).toBe(200);

  return {
    token: verifyRes.body.data.accessToken as string,
    qrToken: verifyRes.body.data.qrToken as string,
  };
}

describe("shop owner workflows", () => {
  beforeAll(async () => {
    repl = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
    });

    process.env.MONGODB_URI = repl.getUri();

    const { connectDb } = await import("../src/config/db");
    const { seed } = await import("../src/seed");
    const { createApp } = await import("../src/app");

    await connectDb(process.env.MONGODB_URI);
    await seed();

    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await repl.stop();
  });

  it("loads dashboard, profile, settings, staff, reports, redemptions, and loyalty card adjustments with shop isolation", async () => {
    const adminToken = await loginAdmin();

    await createShop(adminToken, "51");
    await createShop(adminToken, "52");

    const shop51Token = await loginShop("owner51@shop.local");
    const shop52Token = await loginShop("owner52@shop.local");

    // 1. Dashboard
    const dashRes = await request(app)
      .get("/api/shop/dashboard")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.success).toBe(true);
    expect(dashRes.body.data).toHaveProperty("totalCustomers");

    // 2. Profile GET & PUT
    const profileGet = await request(app)
      .get("/api/shop/profile")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(profileGet.status).toBe(200);
    expect(profileGet.body.data.email).toBe("owner51@shop.local");

    const profilePut = await request(app)
      .put("/api/shop/profile")
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        name: "Shop 51 Updated",
        description: "Updated description",
      });

    expect(profilePut.status).toBe(200);
    expect(profilePut.body.data.name).toBe("Shop 51 Updated");

    // 3. Settings GET & PUT
    const settingsGet = await request(app)
      .get("/api/shop/settings")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(settingsGet.status).toBe(200);

    // openingHours must be an array of objects, not a string.
    const settingsPut = await request(app)
      .put("/api/shop/settings")
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        openingHours: [
          {
            day: "Monday",
            open: "09:00",
            close: "21:00",
            closed: false,
          },
        ],
      });

    expect(settingsPut.status).toBe(200);

    // Verify settings were persisted.
    const settingsAfterUpdate = await request(app)
      .get("/api/shop/settings")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(settingsAfterUpdate.status).toBe(200);
    expect(settingsAfterUpdate.body.data.openingHours).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          day: "Monday",
          open: "09:00",
          close: "21:00",
          closed: false,
        }),
      ])
    );

    // 4. Staff GET & POST
    const staffPost = await request(app)
      .post("/api/shop/staff")
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        name: "Cashier One",
        email: "cashier51@shop.local",
        mobile: "9100000151",
        password: "Staff@12345",
        role: "staff",
      });

    expect([200, 201]).toContain(staffPost.status);

    const staffGet = await request(app)
      .get("/api/shop/staff")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(staffGet.status).toBe(200);
    expect(Array.isArray(staffGet.body.data)).toBe(true);

    // 5. Create offer
    const offerRes = await request(app)
      .post("/api/shop/offers")
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        title: "Buy 2 Get 1",
        description: "Test offer",
        offerType: "stamp",
        targetAudience: "all",
        stampsRequired: 2,
        rewardTitle: "Free Coffee",
        validityType: "fixed",
        startAt: new Date(Date.now() - 3600_000).toISOString(),
        endAt: new Date(Date.now() + 86400_000).toISOString(),
        redemptionLimitType: "unlimited",
        status: "active",
      });

    expect(offerRes.status).toBe(201);

    const offerId = offerRes.body.data._id as string;

    // 6. Register customer and award stamp
    const customer = await registerCustomer("9876500151");

    const purchaseRes = await request(app)
      .post("/api/loyalty/purchase")
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        qrToken: customer.qrToken,
        offerId,
        amount: 200,
        idempotencyKey: "shop-test-purchase-1",
      });

    expect(purchaseRes.status).toBe(200);

    // 7. Loyalty cards list
    const cardsRes = await request(app)
      .get("/api/shop/loyalty-cards")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(cardsRes.status).toBe(200);

    const cardId = cardsRes.body.data.items[0]._id as string;

    // 8. Loyalty card adjustment
    const adjustRes = await request(app)
      .post(`/api/shop/loyalty-cards/${cardId}/adjust`)
      .set("Authorization", `Bearer ${shop51Token}`)
      .send({
        delta: 1,
        reason: "Bonus stamp",
      });

    expect(adjustRes.status).toBe(200);

    // 9. Cross-shop isolation
    const crossAdjust = await request(app)
      .post(`/api/shop/loyalty-cards/${cardId}/adjust`)
      .set("Authorization", `Bearer ${shop52Token}`)
      .send({
        delta: 1,
        reason: "Unauthorized",
      });

    expect([403, 404]).toContain(crossAdjust.status);

    // 10. Redemptions
    const redemptionsRes = await request(app)
      .get("/api/shop/redemptions")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(redemptionsRes.status).toBe(200);

    // 11. Reports
    const reportsRes = await request(app)
      .get("/api/shop/reports")
      .set("Authorization", `Bearer ${shop51Token}`);

    expect(reportsRes.status).toBe(200);

    // 12. Customer token must not access Shop Owner dashboard
    const custOnShop = await request(app)
      .get("/api/shop/dashboard")
      .set("Authorization", `Bearer ${customer.token}`);

    expect(custOnShop.status).toBe(403);
  });
});
