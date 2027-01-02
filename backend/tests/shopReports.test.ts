import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import ExcelJS from "exceljs";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import { LoyaltyCard } from "../src/models/LoyaltyCard";
import { Offer } from "../src/models/Offer";
import { RewardRedemption } from "../src/models/RewardRedemption";
import { ShopCustomer } from "../src/models/ShopCustomer";
import { User } from "../src/models/User";

process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "shop-reports-test-access-secret";
process.env.JWT_REFRESH_SECRET = "shop-reports-test-refresh-secret";
process.env.QR_SECRET = "shop-reports-test-qr-secret";
process.env.ADMIN_EMAIL = "shop-reports-admin@gmail.com";
process.env.ADMIN_PASSWORD = "ShopReports@12345";
process.env.SEED_DEMO = "false";

let repl: MongoMemoryReplSet;
let app: import("express").Express;
let shopToken: string;
let shopId: string;
let ownerId: Types.ObjectId;
let customers: Array<{ _id: Types.ObjectId; name: string; mobile: string }>;
let offerId: Types.ObjectId;

function binaryParser(
  response: NodeJS.ReadableStream,
  callback: (error: Error | null, body?: Buffer) => void
) {
  const chunks: Buffer[] = [];
  response.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  response.on("end", () => callback(null, Buffer.concat(chunks)));
}

async function createShop(adminToken: string, suffix: string) {
  const email = `shop-reports-owner-${suffix}@shop.local`;
  const response = await request(app)
    .post("/api/admin/shops")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: `Reports Shop ${suffix}`,
      ownerName: `Reports Owner ${suffix}`,
      mobile: `92000000${suffix}`,
      email,
      password: "Shop@12345",
      category: "Cafe",
      address: "1 Market Street",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      description: "Shop report export test",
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

async function exportRequest(type: "customers" | "redemptions", format: "csv" | "xlsx") {
  return request(app)
    .get(`/api/shop/reports/export?type=${type}&format=${format}`)
    .set("Authorization", `Bearer ${shopToken}`)
    .buffer(true)
    .parse(binaryParser);
}

async function workbookRows(response: request.Response) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(response.body as Buffer);
  const sheet = workbook.getWorksheet("Report");
  expect(sheet).toBeDefined();
  const headers = sheet!.getRow(1).values as unknown[];
  const rows: unknown[][] = [];
  sheet!.eachRow((row, rowNumber) => {
    if (rowNumber > 1) rows.push((row.values as unknown[]).slice(1));
  });
  return { sheet: sheet!, headers: headers.slice(1), rows };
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

  const adminLogin = await request(app).post("/api/auth/admin/login").send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  expect(adminLogin.status).toBe(200);
  const shop = await createShop(adminLogin.body.data.accessToken, "96");
  shopId = shop.id;
  shopToken = shop.token;
  ownerId = shop.ownerId;

  const offer = await Offer.create({
    shopId,
    title: 'Coffee, "Gold"',
    description: "CSV escaping report offer",
    rewardType: "stamps",
    requiredStamps: 2,
    rewardDescription: "Free drink",
    rewardQuantity: 1,
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    expiryDate: new Date("2027-12-31T23:59:59.000Z"),
    terms: "",
    status: "active",
    repeatable: true,
  });
  offerId = offer._id;

  customers = await User.insertMany(Array.from({ length: 52 }, (_, index) => ({
    name: index === 0 ? 'Customer, "Smith"' : `Report Customer ${index}`,
    mobile: `900000${String(index).padStart(4, "0")}`,
    role: "customer",
    status: index === 1 ? "inactive" : "active",
  })));
  await LoyaltyCard.insertMany(customers.map((customer) => ({
    customerId: customer._id,
    shopId,
    offerId,
    currentStamps: 1,
  })));
  await ShopCustomer.create({
    shopId,
    customerId: customers[0]._id,
    status: "inactive",
  });
  await RewardRedemption.insertMany(customers.map((customer, index) => ({
    rewardId: new Types.ObjectId(),
    customerId: customer._id,
    shopId,
    offerId,
    actorId: ownerId,
    transactionId: `report-tx-${String(index).padStart(3, "0")}`,
    redeemedAt: new Date("2026-10-31T23:59:59.000Z"),
  })));

  const otherShop = await createShop(adminLogin.body.data.accessToken, "97");
  const otherCustomer = await User.create({
    name: "Other Shop Customer",
    mobile: "9000009999",
    role: "customer",
    status: "active",
  });
  const otherOffer = await Offer.create({
    shopId: otherShop.id,
    title: "Other Shop Offer",
    rewardDescription: "Free drink",
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    expiryDate: new Date("2027-12-31T23:59:59.000Z"),
  });
  await LoyaltyCard.create({
    customerId: otherCustomer._id,
    shopId: otherShop.id,
    offerId: otherOffer._id,
  });
  await RewardRedemption.create({
    rewardId: new Types.ObjectId(),
    customerId: otherCustomer._id,
    shopId: otherShop.id,
    offerId: otherOffer._id,
    actorId: otherShop.ownerId,
    transactionId: "other-shop-report-tx",
    redeemedAt: new Date("2026-10-31T23:59:59.000Z"),
  });
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});

describe("Shop Owner report downloads", () => {
  it("downloads every customer row as escaped CSV with shop-specific status", async () => {
    const response = await exportRequest("customers", "csv");
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toMatch(
      new RegExp(`customer-reports-${new Date().toISOString().slice(0, 10)}\\.csv`)
    );

    const csv = (response.body as Buffer).toString("utf8");
    const lines = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(lines[0]).toBe("Name,Mobile,Status");
    expect(lines).toHaveLength(53);
    expect(csv).toContain('"Customer, ""Smith"""');
    expect(lines.join("\n")).toContain("9000000000,Inactive");
    expect(lines.join("\n")).toContain("9000000001,Inactive");
    expect(lines.join("\n")).not.toContain("Other Shop Customer");
  });

  it("downloads every customer row as a readable, formatted Excel workbook", async () => {
    const response = await exportRequest("customers", "xlsx");
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("spreadsheetml");
    expect(response.headers["content-disposition"]).toMatch(
      new RegExp(`customer-reports-${new Date().toISOString().slice(0, 10)}\\.xlsx`)
    );

    const { sheet, headers, rows } = await workbookRows(response);
    expect(headers).toEqual(["Name", "Mobile", "Status"]);
    expect(rows).toHaveLength(52);
    expect(rows).toContainEqual(['Customer, "Smith"', "9000000000", "Inactive"]);
    expect(rows).toContainEqual(["Report Customer 1", "9000000001", "Inactive"]);
    expect(sheet.getRow(1).font.bold).toBe(true);
    expect(sheet.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(sheet.autoFilter).toBeDefined();
  });

  it("downloads every redemption row as CSV with readable timestamps and escaped values", async () => {
    const response = await exportRequest("redemptions", "csv");
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toMatch(
      new RegExp(`redemption-reports-${new Date().toISOString().slice(0, 10)}\\.csv`)
    );

    const csv = (response.body as Buffer).toString("utf8");
    const lines = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(lines[0]).toBe("Customer,Mobile,Offer,Redeemed At,Transaction ID");
    expect(lines).toHaveLength(53);
    expect(csv).toContain('"Coffee, ""Gold"""');
    expect(csv).toContain("2026-10-31 23:59:59 UTC");
    expect(csv).toContain("report-tx-000");
    expect(csv).not.toContain("Other Shop Customer");
  });

  it("downloads every redemption row as a formatted Excel workbook", async () => {
    const response = await exportRequest("redemptions", "xlsx");
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("spreadsheetml");
    expect(response.headers["content-disposition"]).toMatch(
      new RegExp(`redemption-reports-${new Date().toISOString().slice(0, 10)}\\.xlsx`)
    );

    const { sheet, headers, rows } = await workbookRows(response);
    expect(headers).toEqual(["Customer", "Mobile", "Offer", "Redeemed At", "Transaction ID"]);
    expect(rows).toHaveLength(52);
    expect(rows).toContainEqual([
      'Customer, "Smith"',
      "9000000000",
      'Coffee, "Gold"',
      "2026-10-31 23:59:59 UTC",
      "report-tx-000",
    ]);
    expect(sheet.getRow(1).font.bold).toBe(true);
    expect(sheet.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(sheet.autoFilter).toBeDefined();
  });

  it("returns no empty report file and rejects unsupported export formats", async () => {
    const invalidFormat = await request(app)
      .get("/api/shop/reports/export?type=customers&format=pdf")
      .set("Authorization", `Bearer ${shopToken}`);
    expect(invalidFormat.status).toBe(400);

    await LoyaltyCard.deleteMany({ shopId });
    const empty = await exportRequest("customers", "csv");
    expect(empty.status).toBe(404);
  });
});
