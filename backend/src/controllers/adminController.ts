
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { Shop } from "../models/Shop";
import { User } from "../models/User";
import { Offer } from "../models/Offer";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Reward } from "../models/Reward";
import { RewardRedemption } from "../models/RewardRedemption";
import { QrSession } from "../models/QrSession";
import { AdminSettings } from "../models/AdminSettings";
import { SubscriptionPlan } from "../models/SubscriptionPlan";
import { ShopSubscription } from "../models/ShopSubscription";
import { createRazorpayPlan } from "../services/razorpay";
import { AuditLog } from "../models/AuditLog";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { Notification } from "../models/Notification";
import { conflict, notFound, badRequest } from "../utils/errors";
import { normalizeMobile, randomToken, sha256 } from "../utils/crypto";
import { pageParams, pageResult } from "../utils/pagination";
import { writeAudit } from "../services/audit";
import { sendExport } from "../services/reports";
import { publicUploadPath } from "../middleware/upload";
import { ensureDefaultSubscriptionPlans } from "../services/subscriptionPlans";

function shopFilter(req: Request) {
  const filter: Record<string, unknown> = {};

  if (req.query.status) filter.status = req.query.status;
  if (req.query.city) filter.city = req.query.city;

  if (req.query.search) {
    const search = String(req.query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { city: { $regex: search, $options: "i" } },
      { ownerName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  return filter;
}

export async function dashboard(req: Request, res: Response) {
  const now = new Date();
  const period = String(req.query.period ?? "This Month");
  const from = new Date(now);

  if (period === "This Week") {
    const mondayOffset = (from.getDay() + 6) % 7;
    from.setDate(from.getDate() - mondayOffset);
    from.setHours(0, 0, 0, 0);
  } else if (period === "This Year") {
    from.setMonth(0, 1);
    from.setHours(0, 0, 0, 0);
  } else {
    from.setDate(1);
    from.setHours(0, 0, 0, 0);
  }

  const createdInPeriod = { createdAt: { $gte: from, $lte: now } };
  const [
    shops,
    customers,
    transactions,
    redemptions,
    activeOffers,
    pendingShops,
    shopsInPeriod,
    customersInPeriod,
    transactionsInPeriod,
    redemptionsInPeriod,
    offersInPeriod,
  ] = await Promise.all([
    Shop.countDocuments(),
    User.countDocuments({ role: "customer" }),
    LoyaltyTransaction.countDocuments(),
    RewardRedemption.countDocuments(),
    Offer.countDocuments({
      status: "active",
      expiryDate: { $gte: new Date() },
    }),
    Shop.countDocuments({ status: "pending" }),
    Shop.countDocuments(createdInPeriod),
    User.countDocuments({ role: "customer", ...createdInPeriod }),
    LoyaltyTransaction.countDocuments(createdInPeriod),
    RewardRedemption.countDocuments({
      redeemedAt: { $gte: from, $lte: now },
    }),
    Offer.countDocuments(createdInPeriod),
  ]);

  const recent = await LoyaltyTransaction.find()
    .sort({ createdAt: -1 })
    .limit(8)
    .populate("shopId", "name")
    .populate("customerId", "name mobile");

  res.json({
    success: true,
    data: {
      shops,
      customers,
      transactions,
      rewardsRedeemed: redemptions,
      activeOffers,
      pendingShops,
      recent,
      chart: {
        shops: shopsInPeriod,
        customers: customersInPeriod,
        transactions: transactionsInPeriod,
        rewardsRedeemed: redemptionsInPeriod,
        activeOffers: offersInPeriod,
      },
    },
  });
}

export async function listShops(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const filter = shopFilter(req);

  const [items, total] = await Promise.all([
    Shop.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Shop.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function getShop(req: Request, res: Response) {
  const shop = await Shop.findById(req.params.id).populate(
    "ownerId",
    "name email mobile status"
  );

  if (!shop) throw notFound("Shop not found");

  const [offers, customers, transactions] = await Promise.all([
    Offer.countDocuments({ shopId: shop._id }),
    LoyaltyCard.distinct("customerId", { shopId: shop._id }),
    LoyaltyTransaction.countDocuments({ shopId: shop._id }),
  ]);

  res.json({
    success: true,
    data: {
      shop,
      stats: {
        offers,
        customers: customers.length,
        transactions,
      },
    },
  });
}

export async function createShop(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);
  const email = String(req.body.email).toLowerCase();

  if (await User.findOne({ email })) {
    throw conflict("Email is already in use");
  }

  if (await User.findOne({ mobile, role: "shop_owner" })) {
    throw conflict("A shop owner already uses this mobile number");
  }

  let inviteToken: string | undefined;

  const owner = await User.create({
    name: req.body.ownerName,
    mobile,
    email,
    role: "shop_owner",
    status: req.body.password ? "active" : "pending",
    passwordHash: req.body.password
      ? await bcrypt.hash(req.body.password, 10)
      : undefined,
    mobileVerified: true,
  });

  if (!req.body.password) {
    inviteToken = randomToken(24);
    owner.inviteTokenHash = sha256(inviteToken);
    owner.inviteExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );
    await owner.save();
  }

  const shop = await Shop.create({
    name: req.body.name,
    ownerName: req.body.ownerName,
    ownerId: owner._id,
    mobile,
    email,
    category: req.body.category,
    address: req.body.address,
    city: req.body.city,
    state: req.body.state,
    country: req.body.country || "India",
    location: req.body.location,
    description: req.body.description || "",
    status: req.body.status || "active",
    logo: req.file
      ? publicUploadPath(req.file.filename)
      : req.body.logo,
  });

  owner.shopId = shop._id;
  await owner.save();

  await writeAudit(
    req,
    "admin.shop.create",
    "Shop",
    String(shop._id)
  );

  res.status(201).json({
    success: true,
    data: { shop, inviteToken },
  });
}

export async function updateShop(req: Request, res: Response) {
  const shop = await Shop.findById(req.params.id);

  if (!shop) throw notFound("Shop not found");

  const fields = [
    "name",
    "ownerName",
    "category",
    "address",
    "city",
    "state",
    "country",
    "location",
    "description",
    "status",
    "logo",
  ] as const;

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      (shop as unknown as Record<string, unknown>)[field] =
        req.body[field];
    }
  }

  if (req.body.mobile) {
    shop.mobile = normalizeMobile(req.body.mobile);
  }

  if (req.body.email) {
    shop.email = String(req.body.email).toLowerCase();
  }

  if (req.file) {
    shop.logo = publicUploadPath(req.file.filename);
  }

  await shop.save();

  if (req.body.ownerName || req.body.email || req.body.password) {
    const owner = await User.findById(shop.ownerId);

    if (owner) {
      if (req.body.ownerName) owner.name = req.body.ownerName;

      if (req.body.email) {
        owner.email = String(req.body.email).toLowerCase();
      }

      if (req.body.password) {
        owner.passwordHash = await bcrypt.hash(req.body.password, 10);
      }

      await owner.save();
    }
  }

  await writeAudit(
    req,
    "admin.shop.update",
    "Shop",
    String(shop._id)
  );

  res.json({ success: true, data: shop });
}

export async function deleteShop(req: Request, res: Response) {
  const shop = await Shop.findById(req.params.id);

  if (!shop) throw notFound("Shop not found");

  shop.status = "inactive";
  await shop.save();

  await User.updateOne(
    { _id: shop.ownerId },
    { status: "inactive" }
  );

  await writeAudit(
    req,
    "admin.shop.deactivate",
    "Shop",
    String(shop._id)
  );

  res.json({ success: true, data: shop });
}

export async function approveShop(req: Request, res: Response) {
  const shop = await Shop.findById(req.params.id);

  if (!shop) throw notFound("Shop not found");

  shop.status = "active";
  shop.rejectionReason = undefined;
  await shop.save();

  await User.findByIdAndUpdate(shop.ownerId, {
    status: "active",
  });

  await writeAudit(
    req,
    "admin.shop.approve",
    "Shop",
    String(shop._id)
  );

  res.json({ success: true, data: shop });
}

export async function rejectShop(req: Request, res: Response) {
  const shop = await Shop.findById(req.params.id);

  if (!shop) throw notFound("Shop not found");

  shop.status = "rejected";
  shop.rejectionReason =
    req.body.reason || "Rejected by administrator";

  await shop.save();

  await writeAudit(
    req,
    "admin.shop.reject",
    "Shop",
    String(shop._id),
    { reason: shop.rejectionReason }
  );

  res.json({ success: true, data: shop });
}

export async function listOwners(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const filter = { role: "shop_owner" as const };

  const [items, total] = await Promise.all([
    User.find(filter)
      .select("-passwordHash -refreshTokenHashes -inviteTokenHash")
      .populate("shopId", "name status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function listCustomers(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {
    role: "customer",
  };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const search = String(req.query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
    ];
  }

  if (req.query.shopId) {
    const shopId = String(req.query.shopId);
    const customerIds = shopId === "unlinked"
      ? []
      : await LoyaltyCard.distinct("customerId", { shopId });
    filter._id = shopId === "unlinked"
      ? { $nin: await LoyaltyCard.distinct("customerId") }
      : { $in: customerIds };
  }

  const [items, total, allCustomers, active, inactive, linkedIds] = await Promise.all([
    User.find(filter)
      .select("-passwordHash -refreshTokenHashes")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "customer", status: "active" }),
    User.countDocuments({ role: "customer", status: "inactive" }),
    LoyaltyCard.distinct("customerId"),
  ]);

  const customerIds = items.map((customer) => customer._id);
  const cards = customerIds.length
    ? await LoyaltyCard.find({ customerId: { $in: customerIds } }).select("customerId shopId").lean()
    : [];
  const shopIds = [...new Set(cards.map((card) => String(card.shopId)))];
  const shops = shopIds.length ? await Shop.find({ _id: { $in: shopIds } }).select("name").lean() : [];
  const shopNames = new Map(shops.map((shop) => [String(shop._id), shop.name]));
  const associatedByCustomer = new Map<string, Set<string>>();
  cards.forEach((card) => {
    const customerId = String(card.customerId);
    const shopName = shopNames.get(String(card.shopId));
    if (!shopName) return;
    if (!associatedByCustomer.has(customerId)) associatedByCustomer.set(customerId, new Set());
    associatedByCustomer.get(customerId)?.add(shopName);
  });

  res.json({
    success: true,
    data: {
      ...pageResult(items.map((customer) => ({
        ...customer.toObject(),
        associatedShops: [...(associatedByCustomer.get(String(customer._id)) ?? [])].map((name) => ({ name })),
      })), total, page, limit),
      stats: {
        total: allCustomers,
        active,
        inactive,
        linked: linkedIds.length,
        unlinked: Math.max(0, allCustomers - linkedIds.length),
      },
    },
  });
}

export async function updateCustomer(req: Request, res: Response) {
  const user = await User.findOne({
    _id: req.params.id,
    role: "customer",
  });

  if (!user) throw notFound("Customer not found");

  if (req.body.name) user.name = req.body.name;
  if (req.body.status) user.status = req.body.status;
  if (req.body.email) user.email = req.body.email;

  await user.save();

  await writeAudit(
    req,
    "admin.customer.update",
    "User",
    String(user._id)
  );

  res.json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      status: user.status,
      email: user.email,
    },
  });
}

function dateFilter(req: Request) {
  const filter: Record<string, unknown> = {};

  if (req.query.shopId) {
    filter.shopId = req.query.shopId;
  }

  if (req.query.type) {
    filter.type = req.query.type;
  }

  if (req.query.from || req.query.to) {
    filter.createdAt = {
      ...(req.query.from
        ? { $gte: new Date(String(req.query.from)) }
        : {}),
      ...(req.query.to
        ? { $lte: new Date(String(req.query.to)) }
        : {}),
    };
  }

  return filter;
}

export async function listTransactions(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const filter = dateFilter(req);

  if (req.query.search) {
    const search = String(req.query.search).trim();
    const expression = { $regex: search, $options: "i" };
    const [customers, shops, offers] = await Promise.all([
      User.find({ role: "customer", $or: [{ name: expression }, { mobile: expression }] }).distinct("_id"),
      Shop.find({ name: expression }).distinct("_id"),
      Offer.find({ title: expression }).distinct("_id"),
    ]);
    filter.$or = [
      { transactionId: expression },
      { customerId: { $in: customers } },
      { shopId: { $in: shops } },
      { offerId: { $in: offers } },
    ];
  }

  const [items, total] = await Promise.all([
    LoyaltyTransaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("shopId", "name")
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),
    LoyaltyTransaction.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function qrActivity(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {};

  if (req.query.consumed === "true") {
    filter.consumed = true;
  }

  const [items, total] = await Promise.all([
    QrSession.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name mobile")
      .populate("verifiedByShopId", "name"),
    QrSession.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function listRewards(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {};

  if (req.query.shopId) filter.shopId = String(req.query.shopId);
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const expression = { $regex: String(req.query.search).trim(), $options: "i" };
    const [customers, shops] = await Promise.all([
      User.distinct("_id", { role: "customer", $or: [{ name: expression }, { mobile: expression }] }),
      Shop.distinct("_id", { name: expression }),
    ]);
    filter.$or = [
      { title: expression },
      { customerId: { $in: customers } },
      { shopId: { $in: shops } },
    ];
  }

  const [items, total] = await Promise.all([
    Reward.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("shopId", "name")
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),
    Reward.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function listRedemptions(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const filter: Record<string, unknown> = {};
  if (req.query.shopId) filter.shopId = String(req.query.shopId);
  if (req.query.search) {
    const expression = { $regex: String(req.query.search).trim(), $options: "i" };
    const [customers, shops, offers] = await Promise.all([
      User.distinct("_id", { role: "customer", $or: [{ name: expression }, { mobile: expression }] }),
      Shop.distinct("_id", { name: expression }),
      Offer.distinct("_id", { title: expression }),
    ]);
    filter.$or = [
      { customerId: { $in: customers } },
      { shopId: { $in: shops } },
      { offerId: { $in: offers } },
    ];
  }

  const [items, total] = await Promise.all([
    RewardRedemption.find(filter)
      .sort({ redeemedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("shopId", "name")
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),
    RewardRedemption.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

async function reportRows(type: string) {
  if (type === "shops") {
    const shops = await Shop.find().sort({ createdAt: -1 });

    return shops.map((shop) => ({
      name: shop.name,
      owner: shop.ownerName,
      city: shop.city,
      status: shop.status,
      category: shop.category,
      createdAt: shop.createdAt.toISOString(),
    }));
  }

  if (type === "customers") {
    const customers = await User.find({
      role: "customer",
    }).sort({ createdAt: -1 });

    return customers.map((user) => ({
      name: user.name,
      mobile: user.mobile,
      status: user.status,
      createdAt: user.createdAt.toISOString(),
    }));
  }

  if (type === "redemptions") {
    const rows = await RewardRedemption.find()
      .populate("shopId", "name")
      .populate("customerId", "name mobile")
      .sort({ redeemedAt: -1 });

    return rows.map((row) => ({
      shop:
        (row.shopId as unknown as { name?: string })?.name ?? "",
      customer:
        (row.customerId as unknown as { name?: string })?.name ?? "",
      mobile:
        (row.customerId as unknown as { mobile?: string })?.mobile ?? "",
      redeemedAt: row.redeemedAt.toISOString(),
      transactionId: row.transactionId,
    }));
  }

  const rows = await LoyaltyTransaction.find()
    .populate("shopId", "name")
    .populate("customerId", "name mobile")
    .populate("offerId", "title")
    .sort({ createdAt: -1 })
    .limit(5000);

  return rows.map((row) => ({
    transactionId: row.transactionId,
    type: row.type,
    shop:
      (row.shopId as unknown as { name?: string })?.name ?? "",
    customer:
      (row.customerId as unknown as { name?: string })?.name ?? "",
    offer:
      (row.offerId as unknown as { title?: string })?.title ?? "",
    stampsEarned: row.stampsEarned,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function reports(req: Request, res: Response) {
  const type = String(req.query.type ?? "transactions");
  const [rows, totalShops, totalCustomers, totalTransactions, rewardsRedeemed, stampTotals] = await Promise.all([
    reportRows(type),
    Shop.countDocuments(),
    User.countDocuments({ role: "customer" }),
    LoyaltyTransaction.countDocuments(),
    Reward.countDocuments({ status: "redeemed" }),
    LoyaltyTransaction.aggregate([{ $group: { _id: null, total: { $sum: "$stampsEarned" } } }]),
  ]);

  res.json({
    success: true,
    data: {
      type,
      rows,
      summary: {
        totalShops,
        totalCustomers,
        totalTransactions,
        rewardsRedeemed,
        stampsIssued: stampTotals[0]?.total ?? 0,
      },
    },
  });
}

export async function exportReports(req: Request, res: Response) {
  const type = String(req.query.type ?? "transactions");
  const format = String(req.query.format ?? "csv");

  if (!["csv", "xlsx"].includes(format)) {
    throw badRequest("format must be csv or xlsx");
  }

  const rows = await reportRows(type);

  await sendExport(res, format, `${type}-report`, rows);
}

export async function getSettings(_req: Request, res: Response) {
  const settings = await AdminSettings.findOne({
    key: "platform",
  });

  const plans = await SubscriptionPlan.find().sort({
    priceMonthly: 1,
  });

  res.json({
    success: true,
    data: { settings, plans },
  });
}

export async function updateSettings(req: Request, res: Response) {
  const settings = await AdminSettings.findOneAndUpdate(
    { key: "platform" },
    { $set: req.body },
    { new: true, upsert: true }
  );

  await writeAudit(
    req,
    "admin.settings.update",
    "AdminSettings",
    String(settings?._id)
  );

  res.json({ success: true, data: settings });
}

export async function listPlans(_req: Request, res: Response) {
  await ensureDefaultSubscriptionPlans();
  res.json({
    success: true,
    data: await SubscriptionPlan.find().sort({
      priceMonthly: 1,
    }),
  });
}

export async function listSubscriptions(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const [items, total] = await Promise.all([
    ShopSubscription.find()
      .populate("shopId", "name email")
      .populate("ownerId", "name email")
      .populate("planId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ShopSubscription.countDocuments(),
  ]);
  res.json({ success: true, data: pageResult(items, total, page, limit) });
}

export async function assignSubscription(req: Request, res: Response) {
  const { shopId, planId, durationMonths } = req.body as {
    shopId: string;
    planId: string;
    durationMonths: number;
  };
  const [shop, plan] = await Promise.all([
    Shop.findById(shopId),
    SubscriptionPlan.findOne({ _id: planId, active: true }),
  ]);
  if (!shop) throw notFound("Shop not found");
  if (!plan) throw notFound("This subscription plan is unavailable");

  if (plan.trialDays > 0) {
    const previousTrial = await ShopSubscription.exists({ shopId, planId });
    if (previousTrial) throw conflict("This shop has already used this free trial.");
  }

  await ShopSubscription.updateMany(
    {
      shopId,
      status: "active",
      gateway: { $in: ["free", "admin"] },
      currentPeriodEnd: { $lte: new Date() },
    },
    { $set: { status: "expired" } },
  );
  const current = await ShopSubscription.findOne({
    shopId,
    status: { $in: ["created", "authenticated", "active", "past_due"] },
  }).sort({ createdAt: -1 });
  if (current?.gateway === "razorpay") {
    throw conflict("This shop has an active payment subscription. Cancel it before assigning another plan.");
  }
  if (current) {
    current.status = "cancelled";
    await current.save();
  }

  const start = new Date();
  let end: Date | undefined;
  if (plan.trialDays > 0) {
    end = new Date(start.getTime() + plan.trialDays * 24 * 60 * 60 * 1000);
  } else if (durationMonths > 0) {
    end = new Date(start);
    end.setMonth(end.getMonth() + durationMonths);
  }
  const subscription = await ShopSubscription.create({
    shopId,
    ownerId: shop.ownerId,
    planId: plan._id,
    planName: plan.name,
    amountMonthly: plan.priceMonthly,
    currency: plan.currency,
    entitlements: plan.entitlements,
    gateway: "admin",
    status: "active",
    ...(plan.trialDays > 0 ? { trialShopId: shop._id } : {}),
    currentPeriodStart: start,
    currentPeriodEnd: end,
    cancelAtCycleEnd: false,
  });
  await writeAudit(req, "admin.subscription.assign", "ShopSubscription", String(subscription._id));
  res.status(201).json({ success: true, data: subscription });
}

export async function createPlan(req: Request, res: Response) {
  const plan = await SubscriptionPlan.create(req.body);
  try {
    if (plan.priceMonthly > 0) {
      plan.razorpayPlanId = await createRazorpayPlan(plan, String(plan._id));
      await plan.save();
    }
  } catch (error) {
    await plan.deleteOne();
    throw error;
  }

  await writeAudit(req, "admin.plan.create", "SubscriptionPlan", String(plan._id));

  res.status(201).json({
    success: true,
    data: plan,
  });
}

export async function updatePlan(req: Request, res: Response) {
  const plan = await SubscriptionPlan.findById(req.params.id);
  if (!plan) throw notFound("Plan not found");

  const next = { ...plan.toObject(), ...req.body };
  const paymentDefinitionChanged =
    next.name !== plan.name ||
    next.description !== plan.description ||
    next.priceMonthly !== plan.priceMonthly ||
    next.currency !== plan.currency;
  let gatewayPlanId = plan.razorpayPlanId;
  if (next.priceMonthly > 0 && paymentDefinitionChanged) {
    gatewayPlanId = await createRazorpayPlan(next, String(plan._id));
  } else if (next.priceMonthly <= 0) {
    gatewayPlanId = undefined;
  }

  plan.name = next.name;
  plan.description = next.description;
  plan.priceMonthly = next.priceMonthly;
  plan.trialDays = next.trialDays ?? 0;
  plan.currency = next.currency;
  plan.features = next.features;
  plan.entitlements = next.entitlements;
  plan.active = next.active;
  plan.razorpayPlanId = gatewayPlanId;
  await plan.save();

  await writeAudit(req, "admin.plan.update", "SubscriptionPlan", String(plan._id));

  res.json({ success: true, data: plan });
}

export async function deletePlan(req: Request, res: Response) {
  const plan = await SubscriptionPlan.findByIdAndUpdate(
    req.params.id,
    { $set: { active: false } },
    { new: true },
  );
  if (!plan) throw notFound("Plan not found");
  await writeAudit(req, "admin.plan.archive", "SubscriptionPlan", String(plan._id));
  res.json({ success: true, data: plan });
}

export async function auditLogs(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const [items, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

// ==========================================
// SUPER ADMIN NOTIFICATIONS
// ==========================================

export async function listNotifications(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const userId = req.auth!.id;

  const filter = { userId };

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      userId,
      read: false,
    }),
  ]);

  res.json({
    success: true,
    data: {
      ...pageResult(items, total, page, limit),
      unreadCount,
    },
  });
}

export async function markNotificationRead(req: Request, res: Response) {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.id,
      userId: req.auth!.id,
    },
    {
      $set: { read: true },
    },
    {
      new: true,
    }
  );

  if (!notification) {
    throw notFound("Notification not found");
  }

  res.json({
    success: true,
    data: notification,
  });
}

export async function markAllNotificationsRead(
  req: Request,
  res: Response
) {
  const result = await Notification.updateMany(
    {
      userId: req.auth!.id,
      read: false,
    },
    {
      $set: { read: true },
    }
  );

  res.json({
    success: true,
    data: {
      modifiedCount: result.modifiedCount,
    },
  });
}
