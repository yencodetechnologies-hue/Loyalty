import bcrypt from "bcryptjs";
import { connectDb, disconnectDb } from "./config/db";
import { env } from "./config/env";
import { User } from "./models/User";
import { Shop } from "./models/Shop";
import { Offer } from "./models/Offer";
import { AdminSettings } from "./models/AdminSettings";
import { SubscriptionPlan } from "./models/SubscriptionPlan";
import { ensureDefaultSubscriptionPlans } from "./services/subscriptionPlans";

export async function seed() {
  await SubscriptionPlan.deleteMany({
    $or: [
      { name: "Starter", description: "Single location loyalty", priceMonthly: 0, features: ["1 shop", "QR stamps", "Basic reports"] },
      { name: "Growth", description: "Growing shops", priceMonthly: 999, features: ["Staff accounts", "Exports", "Offer images"] },
      { name: "Scale", description: "Multi-location operators", priceMonthly: 2499, features: ["Priority support", "Advanced reports"] },
    ],
  });

  await ensureDefaultSubscriptionPlans();

  await AdminSettings.updateOne(
    { key: "platform" },
    {
      $setOnInsert: {
        key: "platform",
        brandName: env.appName,
        supportEmail: "support@loyalty.local",
        qrTtlSeconds: env.qrTtlSeconds,
      },
    },
    { upsert: true }
  );

  const passwordHash = await bcrypt.hash(env.adminPassword, 10);
  const adminEmail = env.adminEmail.trim().toLowerCase();
  let admin = await User.findOne({ role: "super_admin", email: adminEmail });
  if (!admin) {
    admin = await User.findOne({ role: "super_admin", mobile: env.adminMobile });
  }

  if (admin) {
    admin.name = env.adminName;
    admin.email = adminEmail;
    admin.status = "active";
    admin.passwordHash = passwordHash;
    admin.mobileVerified = true;
    admin.refreshTokenHashes = [];
    await admin.save();
  } else {
    await User.create({
      name: env.adminName,
      email: adminEmail,
      mobile: env.adminMobile,
      role: "super_admin",
      status: "active",
      passwordHash,
      mobileVerified: true,
    });
  }
  console.log(`Seeded super admin ${env.adminEmail}`);

  if (env.seedDemo) {
    const demoEmail = "owner@freshjuice.local";
    let owner = await User.findOne({ email: demoEmail });
    if (!owner) {
      owner = await User.create({
        name: "Asha Raman",
        email: demoEmail,
        mobile: "9000000001",
        role: "shop_owner",
        status: "active",
        passwordHash: await bcrypt.hash("Shop@12345", 10),
        mobileVerified: true,
      });
      const shop = await Shop.create({
        name: "Fresh Juice Center",
        ownerName: "Asha Raman",
        ownerId: owner._id,
        mobile: "9000000001",
        email: demoEmail,
        category: "Juice",
        address: "12 Market Street",
        city: "Chennai",
        state: "Tamil Nadu",
        country: "India",
        description: "Fresh juices and loyalty rewards.",
        status: "active",
        openingHours: [
          { day: "Monday", open: "09:00", close: "21:00", closed: false },
          { day: "Sunday", open: "10:00", close: "18:00", closed: false },
        ],
      });
      owner.shopId = shop._id;
      await owner.save();
      const start = new Date();
      const expiry = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
      await Offer.create({
        shopId: shop._id,
        title: "Buy 5 Juices, Get 1 Free",
        description: "Collect five stamps and redeem one free juice.",
        rewardType: "stamps",
        requiredStamps: 5,
        rewardDescription: "1 Free Juice",
        rewardQuantity: 1,
        startDate: start,
        expiryDate: expiry,
        terms: "One stamp per qualifying purchase. Reward can be redeemed once per cycle.",
        status: "active",
        repeatable: true,
      });
      console.log("Seeded demo shop owner owner@freshjuice.local / Shop@12345");
    }
  }
}

async function main() {
  await connectDb();
  await seed();
  await disconnectDb();
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
