
import { Request, Response } from "express";
import { randomInt } from "crypto";
import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { Shop } from "../models/Shop";
import { Offer } from "../models/Offer";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Reward } from "../models/Reward";
import { RewardRedemption } from "../models/RewardRedemption";
import { ShopCustomer } from "../models/ShopCustomer";
import { User } from "../models/User";
import {
  ShopStaff,
  STAFF_PERMISSIONS,
  StaffPermission,
  ShopStaffRole,
} from "../models/ShopStaff";
import { QrSession } from "../models/QrSession";
import { Notification } from "../models/Notification";
import { badRequest, notFound, conflict, forbidden } from "../utils/errors";
import { normalizeMobile } from "../utils/crypto";
import { pageParams, pageResult } from "../utils/pagination";
import { writeAudit } from "../services/audit";
import { publicUploadPath } from "../middleware/upload";
import { sendExport } from "../services/reports";
import { adjustStamps } from "../services/loyalty";
import { notifyUser } from "../services/notifications";

function shopId(req: Request) {
  return String(req.shopId);
}

const staffRolePermissions: Record<ShopStaffRole, StaffPermission[]> = {
  manager: [...STAFF_PERMISSIONS],
  cashier: ["scan", "add_stamps", "redeem"],
  custom: [],
};

function subtractUtcMonths(date: Date, months: number) {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return target;
}

export async function dashboard(req: Request, res: Response) {
  const id = shopId(req);
  const now = new Date();
  const supportedPeriods = ["today", "week", "month", "3months", "6months", "year"] as const;
  const requestedPeriod = String(req.query.period ?? "month");
  const period = supportedPeriods.find((value) => value === requestedPeriod) ?? "month";
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const periodStart = period === "today"
    ? todayStart
    : period === "week"
      ? new Date(Date.UTC(todayStart.getUTCFullYear(), todayStart.getUTCMonth(), todayStart.getUTCDate() - 6))
      : subtractUtcMonths(todayStart, period === "month" ? 1 : period === "3months" ? 3 : period === "6months" ? 6 : 12);
  const shopObjectId = new Types.ObjectId(id);

  const customerIds = await LoyaltyCard.distinct("customerId", {
    shopId: id,
  });

  const todayIds = await LoyaltyTransaction.distinct("customerId", {
    shopId: id,
    createdAt: { $gte: todayStart },
  });

  const [
    cards,
    activeOffers,
    stamps,
    rewardsAvailable,
    rewardsRedeemed,
    totalTransactions,
    transactions,
    firstShopCustomers,
    activityRows,
  ] = await Promise.all([
    LoyaltyCard.countDocuments({ shopId: id }),
    Offer.countDocuments({
      shopId: id,
      status: "active",
      startDate: { $lte: now },
      expiryDate: { $gte: now },
    }),
    LoyaltyTransaction.aggregate([
      { $match: { shopId: shopObjectId, type: "stamp", status: "completed" } },
      { $group: { _id: null, total: { $sum: "$stampsEarned" } } },
    ]),
    Reward.countDocuments({
      shopId: id,
      status: "available",
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: now } }],
    }),
    RewardRedemption.countDocuments({ shopId: id }),
    LoyaltyTransaction.countDocuments({ shopId: id, status: "completed" }),
    LoyaltyTransaction.find({ shopId: id, status: "completed", createdAt: { $gte: periodStart, $lte: now } })
      .sort({ createdAt: -1 })
      .limit(12)
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),
    LoyaltyCard.aggregate([
      { $match: { shopId: shopObjectId } },
      { $group: { _id: "$customerId", firstSeen: { $min: "$createdAt" } } },
      { $match: { firstSeen: { $gte: periodStart, $lte: now } } },
      { $sort: { firstSeen: -1 } },
      { $limit: 12 },
      { $lookup: { from: User.collection.name, localField: "_id", foreignField: "_id", as: "customer" } },
      { $unwind: "$customer" },
      { $project: { _id: 0, kind: { $literal: "customer_joined" }, createdAt: "$firstSeen", customerId: { _id: "$customer._id", name: "$customer.name" } } },
    ]),
    LoyaltyTransaction.aggregate([
      { $match: { shopId: shopObjectId, status: "completed", type: { $in: ["stamp", "redemption"] }, createdAt: { $gte: periodStart, $lte: now } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, customers: { $addToSet: "$customerId" } } },
      { $project: { _id: 0, date: "$_id", count: { $size: "$customers" } } },
    ]),
  ]);

  const countsByDate = new Map<string, number>(activityRows.map((row: { date: string; count: number }) => [row.date, row.count]));
  const activity = [];
  for (const date = new Date(periodStart); date <= now; date.setUTCDate(date.getUTCDate() + 1)) {
    const key = date.toISOString().slice(0, 10);
    activity.push({ date: key, count: countsByDate.get(key) ?? 0 });
  }
  const recentActivity = [
    ...firstShopCustomers,
    ...transactions.map((transaction) => ({
      ...transaction.toObject(),
      kind: transaction.type === "stamp" ? "stamp_awarded" : transaction.type === "redemption" ? "reward_redeemed" : "stamp_adjusted",
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  res.json({
    success: true,
    data: {
      totalCustomers: customerIds.length,
      todayCustomers: todayIds.length,
      totalLoyaltyCards: cards,
      activeOffers,
      stampsAwarded: stamps[0]?.total ?? 0,
      rewardsAvailable,
      rewardsRedeemed,
      totalTransactions,
      activity,
      recent: recentActivity,
      period,
    },
  });
}

const notificationTypesByPreference = {
  newCustomer: "new_customer",
  rewardRedeemed: "reward_redeemed",
  offerExpiry: "offer_expiry",
  dailySummary: "daily_summary",
} as const;

async function shopNotificationFilter(req: Request) {
  const shop = await Shop.findById(shopId(req)).select("settings.notifications");
  if (!shop) throw notFound("Shop not found");

  const disabledTypes = Object.entries(notificationTypesByPreference)
    .filter(([preference]) => shop.settings?.notifications?.[preference as keyof typeof notificationTypesByPreference] === false)
    .map(([, type]) => type);

  return {
    userId: req.auth!.id,
    $or: [{ shopId: shopId(req) }, { shopId: { $exists: false } }],
    ...(disabledTypes.length > 0 ? { type: { $nin: disabledTypes } } : {}),
  };
}

export async function listNotifications(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const filter = await shopNotificationFilter(req);

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, read: false }),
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
  const filter = await shopNotificationFilter(req);
  const notification = await Notification.findOneAndUpdate(
    {
      ...filter,
      _id: req.params.id,
    },
    { $set: { read: true } },
    { new: true }
  );

  if (!notification) throw notFound("Notification not found");

  res.json({ success: true, data: notification });
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const filter = await shopNotificationFilter(req);
  const result = await Notification.updateMany(
    {
      ...filter,
      userId: req.auth!.id,
      read: false,
    },
    { $set: { read: true } }
  );

  res.json({
    success: true,
    data: { modifiedCount: result.modifiedCount },
  });
}

export async function getProfile(req: Request, res: Response) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  if (!shop.shopCode) await shop.save();

  res.json({
    success: true,
    data: shop,
  });
}

export async function updateProfile(req: Request, res: Response) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  const fields = [
    "name",
    "ownerName",
    "category",
    "address",
    "city",
    "state",
    "country",
    "description",
    "status",
    "openingHours",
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

  await shop.save();

  await writeAudit(
    req,
    "shop.profile.update",
    "Shop",
    String(shop._id)
  );

  res.json({
    success: true,
    data: shop,
  });
}

export async function uploadLogo(req: Request, res: Response) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  if (!req.file) {
    throw notFound("Image file is required");
  }

  shop.logo = publicUploadPath(req.file.filename);

  await shop.save();

  res.json({
    success: true,
    data: shop,
  });
}

export async function listOffers(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {
    shopId: shopId(req),
  };

  if (req.query.status) {
    filter.status = req.query.status === "inactive"
      ? { $in: ["inactive", "draft"] }
      : req.query.status;
  }

  if (req.query.search) {
    filter.title = {
      $regex: String(req.query.search),
      $options: "i",
    };
  }

  const [items, total] = await Promise.all([
    Offer.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Offer.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function getOffer(req: Request, res: Response) {
  const offer = await Offer.findOne({
    _id: req.params.id,
    shopId: shopId(req),
  });

  if (!offer) {
    throw notFound("Offer not found");
  }

  res.json({
    success: true,
    data: offer,
  });
}

export async function createOffer(req: Request, res: Response) {
  const offer = await Offer.create({
    ...req.body,
    shopId: shopId(req),
    image: req.file
      ? publicUploadPath(req.file.filename)
      : undefined,
  });

  const cards = await LoyaltyCard.distinct("customerId", {
    shopId: shopId(req),
  });

  await Promise.all(
    cards.map((customerId) =>
      notifyUser({
        userId: String(customerId),
        shopId: shopId(req),
        type: "new_offer",
        title: "New shop offer",
        body: `${offer.title} is now available.`,
        preference: "offers",
      })
    )
  );

  await writeAudit(
    req,
    "shop.offer.create",
    "Offer",
    String(offer._id)
  );

  res.status(201).json({
    success: true,
    data: offer,
  });
}

export async function updateOffer(req: Request, res: Response) {
  const offer = await Offer.findOne({
    _id: req.params.id,
    shopId: shopId(req),
  });

  if (!offer) {
    throw notFound("Offer not found");
  }

  Object.assign(offer, req.body);

  if (req.file) {
    offer.image = publicUploadPath(req.file.filename);
  }

  await offer.save();

  await writeAudit(
    req,
    "shop.offer.update",
    "Offer",
    String(offer._id)
  );

  res.json({
    success: true,
    data: offer,
  });
}

export async function deleteOffer(req: Request, res: Response) {
  const offer = await Offer.findOne({
    _id: req.params.id,
    shopId: shopId(req),
  });

  if (!offer) {
    throw notFound("Offer not found");
  }

  offer.status = "inactive";

  await offer.save();

  await writeAudit(
    req,
    "shop.offer.deactivate",
    "Offer",
    String(offer._id)
  );

  res.json({
    success: true,
    data: offer,
  });
}

export async function uploadOfferImage(
  req: Request,
  res: Response
) {
  const offer = await Offer.findOne({
    _id: req.params.id,
    shopId: shopId(req),
  });

  if (!offer) {
    throw notFound("Offer not found");
  }

  if (!req.file) {
    throw notFound("Image file is required");
  }

  offer.image = publicUploadPath(req.file.filename);

  await offer.save();

  res.json({
    success: true,
    data: offer,
  });
}

export async function listCustomers(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const id = shopId(req);
  const requestedStatus = String(req.query.status ?? "all").toLowerCase();
  if (!["all", "active", "inactive"].includes(requestedStatus)) {
    throw badRequest("Customer status filter must be all, active, or inactive");
  }

  const ids = await LoyaltyCard.distinct("customerId", {
    shopId: id,
  });
  const inactiveShopCustomerIds = await ShopCustomer.distinct("customerId", {
    shopId: id,
    status: "inactive",
  });

  const filter: Record<string, unknown> = {
    _id: { $in: ids },
    role: "customer",
  };
  const conditions: Record<string, unknown>[] = [];

  if (requestedStatus === "active") {
    conditions.push({ status: "active" }, { _id: { $nin: inactiveShopCustomerIds } });
  } else if (requestedStatus === "inactive") {
    conditions.push({
      $or: [
        { status: { $ne: "active" } },
        { _id: { $in: inactiveShopCustomerIds } },
      ],
    });
  }

  const search = String(req.query.search ?? "").trim().slice(0, 100);
  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    conditions.push({
      $or: [
        {
          name: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
        {
          mobile: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
      ],
    });
  }
  if (conditions.length) {
    filter.$and = conditions;
  }

  const [items, total, allCustomers, activeCustomers] = await Promise.all([
    User.find(filter)
      .select("name mobile email status createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    User.countDocuments(filter),
    User.countDocuments({ _id: { $in: ids }, role: "customer" }),
    User.countDocuments({
      _id: { $in: ids, $nin: inactiveShopCustomerIds },
      role: "customer",
      status: "active",
    }),
  ]);
  const inactiveShopCustomerIdSet = new Set(inactiveShopCustomerIds.map(String));
  const customers = items.map((customer) => {
    const accountStatus = customer.status;
    const isActive = accountStatus === "active" && !inactiveShopCustomerIdSet.has(String(customer._id));
    return {
      ...customer.toObject(),
      accountStatus,
      status: isActive ? "active" : "inactive",
      canActivate: accountStatus === "active",
    };
  });

  res.json({
    success: true,
    data: {
      ...pageResult(customers, total, page, limit),
      summary: {
        total: allCustomers,
        active: activeCustomers,
        inactive: allCustomers - activeCustomers,
      },
    },
  });
}

export async function setCustomerStatus(req: Request, res: Response) {
  const id = shopId(req);
  const customerId = String(req.params.id);
  if (!Types.ObjectId.isValid(customerId)) {
    throw notFound("Customer not found for this shop");
  }

  const [customer, hasLoyaltyCard] = await Promise.all([
    User.findOne({ _id: customerId, role: "customer" }).select("status"),
    LoyaltyCard.exists({ customerId, shopId: id }),
  ]);
  if (!customer || !hasLoyaltyCard) {
    throw notFound("Customer not found for this shop");
  }
  if (req.body.status === "active" && customer.status !== "active") {
    throw forbidden("The customer account is inactive and can only be reactivated by an administrator");
  }

  const statusRecord = await ShopCustomer.findOneAndUpdate(
    { shopId: id, customerId: customer._id },
    { $set: { status: req.body.status } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  await writeAudit(
    req,
    "customer.status.update",
    "ShopCustomer",
    String(statusRecord._id),
    { customerId: String(customer._id), status: req.body.status },
    id
  );

  res.json({
    success: true,
    data: {
      id: String(customer._id),
      status: req.body.status,
      accountStatus: customer.status,
      canActivate: customer.status === "active",
    },
  });
}

export async function listCards(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);
  const id = shopId(req);

  const filter = {
    shopId: id,
  };

  const [items, total] = await Promise.all([
    LoyaltyCard.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name mobile")
      .populate(
        "offerId",
        "title requiredStamps rewardType spendThreshold"
      ),

    LoyaltyCard.countDocuments(filter),
  ]);

  if (req.query.includeSummary === "true") {
    const [totals] = await LoyaltyCard.aggregate([
      { $match: { shopId: new Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          totalStamps: { $sum: "$currentStamps" },
          averageCycle: { $avg: "$cycle" },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        ...pageResult(items, total, page, limit),
        summary: {
          totalCards: total,
          totalStamps: totals?.totalStamps ?? 0,
          averageCycle: totals?.averageCycle ?? 0,
        },
      },
    });
    return;
  }

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function listTransactions(
  req: Request,
  res: Response
) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {
    shopId: shopId(req),
  };

  if (req.query.type) {
    filter.type = req.query.type;
  }

  const [items, total] = await Promise.all([
    LoyaltyTransaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),

    LoyaltyTransaction.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function listRedemptions(
  req: Request,
  res: Response
) {
  const { page, limit, skip } = pageParams(req);
  const id = shopId(req);
  const fromValue = req.query.from === undefined ? undefined : String(req.query.from);
  const toValue = req.query.to === undefined ? undefined : String(req.query.to);
  if ((fromValue === undefined) !== (toValue === undefined)) {
    throw badRequest("Both redemption date range values are required");
  }

  const filter: Record<string, unknown> = {
    shopId: id,
  };
  let aggregateDateFilter: Record<string, Date> | undefined;
  if (fromValue !== undefined && toValue !== undefined) {
    const from = new Date(fromValue);
    const to = new Date(toValue);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      throw badRequest("Redemption date range is invalid");
    }
    filter.redeemedAt = { $gte: from, $lte: to };
    aggregateDateFilter = { $gte: from, $lte: to };
  }

  const includeSummary = req.query.includeSummary === "true";
  let itemsQuery = RewardRedemption.find(filter)
    .sort({ redeemedAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("customerId", "name mobile")
    .populate("offerId", "title");
  if (includeSummary) {
    itemsQuery = itemsQuery
      .populate("rewardId", "title description quantity status")
      .populate("shopId", "name")
      .populate("actorId", "name");
  }

  const [items, total] = await Promise.all([
    itemsQuery,
    RewardRedemption.countDocuments(filter),
  ]);
  const result = pageResult(items, total, page, limit);

  if (includeSummary) {
    const [customerIds, offerIds, repeatCounts] = await Promise.all([
      RewardRedemption.distinct("customerId", filter),
      RewardRedemption.distinct("offerId", filter),
      RewardRedemption.aggregate([
        {
          $match: {
            shopId: new Types.ObjectId(id),
            ...(aggregateDateFilter ? { redeemedAt: aggregateDateFilter } : {}),
          },
        },
        { $group: { _id: "$customerId", redemptions: { $sum: 1 } } },
        { $match: { redemptions: { $gt: 1 } } },
        {
          $group: {
            _id: null,
            repeatRedemptions: { $sum: { $subtract: ["$redemptions", 1] } },
          },
        },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        ...result,
        summary: {
          total,
          customers: customerIds.length,
          offers: offerIds.length,
          repeatRedemptions: repeatCounts[0]?.repeatRedemptions ?? 0,
        },
      },
    });
    return;
  }

  res.json({
    success: true,
    data: result,
  });
}

export async function adjustCard(req: Request, res: Response) {
  if (req.auth?.role !== "shop_owner") {
    throw forbidden("Only the shop owner can adjust stamps");
  }

  const card = await adjustStamps(
    req,
    String(req.params.id),
    req.body
  );

  res.json({
    success: true,
    data: card,
  });
}

async function shopReportRows(id: string, type: string) {
  if (type === "redemptions") {
    const rows = await RewardRedemption.find({
      shopId: id,
    })
      .populate("customerId", "name mobile")
      .populate("offerId", "title")
      .sort({ redeemedAt: -1 });

    return rows.map((row) => ({
      Customer:
        (row.customerId as unknown as { name?: string })?.name ??
        "",

      Mobile:
        (row.customerId as unknown as { mobile?: string })
          ?.mobile ?? "",

      Offer:
        (row.offerId as unknown as { title?: string })?.title ??
        "",

      "Redeemed At": `${row.redeemedAt.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "")} UTC`,
      "Transaction ID": row.transactionId,
    }));
  }

  if (type === "customers") {
    const ids = await LoyaltyCard.distinct("customerId", {
      shopId: id,
    });

    const [users, inactiveIds] = await Promise.all([
      User.find({ _id: { $in: ids }, role: "customer" }).sort({ createdAt: -1 }),
      ShopCustomer.distinct("customerId", { shopId: id, status: "inactive" }),
    ]);
    const inactiveCustomerIds = new Set(inactiveIds.map(String));

    return users.map((user) => ({
      Name: user.name,
      Mobile: user.mobile,
      Status:
        user.status === "active" && !inactiveCustomerIds.has(String(user._id))
          ? "Active"
          : "Inactive",
    }));
  }

  const rows = await LoyaltyTransaction.find({
    shopId: id,
  })
    .populate("customerId", "name mobile")
    .populate("offerId", "title")
    .sort({ createdAt: -1 });

  return rows.map((row) => ({
    transactionId: row.transactionId,
    type: row.type,

    customer:
      (row.customerId as unknown as { name?: string })?.name ??
      "",

    offer:
      (row.offerId as unknown as { title?: string })?.title ??
      "",

    stampsEarned: row.stampsEarned,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function reports(req: Request, res: Response) {
  const type = String(req.query.type ?? "transactions");

  const rows = await shopReportRows(shopId(req), type);

  res.json({
    success: true,
    data: {
      type,
      rows,
    },
  });
}

export async function exportReports(
  req: Request,
  res: Response
) {
  const type = String(req.query.type ?? "transactions");
  const format = String(req.query.format ?? "csv");
  if (!["csv", "xlsx"].includes(format)) {
    throw badRequest("format must be csv or xlsx");
  }

  const rows = await shopReportRows(shopId(req), type);
  if (!rows.length) {
    throw notFound("There are no report records to export");
  }

  const reportName =
    type === "customers"
      ? "customer-reports"
      : type === "redemptions"
        ? "redemption-reports"
        : `shop-${type}-reports`;
  const date = new Date().toISOString().slice(0, 10);
  await sendExport(res, format, `${reportName}-${date}`, rows);
}

export async function qrActivity(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter = {
    verifiedByShopId: shopId(req),
  };

  const [items, total] = await Promise.all([
    QrSession.find(filter)
      .sort({ verifiedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name"),

    QrSession.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

// ==========================================
// STAFF MANAGEMENT
// ==========================================

export async function listStaff(req: Request, res: Response) {
  const staff = await ShopStaff.find({
    shopId: shopId(req),
  })
    .sort({ createdAt: -1 })
    .populate("userId", "name email mobile status");

  res.json({
    success: true,
    data: staff.map((member) => {
      const item = member.toObject();
      if (
        item.permissionsVersion !== 2 &&
        item.permissions.includes("scan") &&
        !item.permissions.includes("add_stamps")
      ) {
        item.permissions = [...item.permissions, "add_stamps"];
      }
      return item;
    }),
  });
}

export async function createStaff(req: Request, res: Response) {
  if (req.auth?.role !== "shop_owner") {
    throw forbidden("Only the shop owner can add staff");
  }

  const email = String(req.body.email).toLowerCase();
  const mobile = normalizeMobile(req.body.mobile);

  if (await User.findOne({ $or: [{ email }, { mobile }] })) {
    throw conflict("Email or mobile number is already in use");
  }

  const user = await User.create({
    name: req.body.name,
    email,
    mobile,
    role: "shop_staff",
    status: "active",
    shopId: shopId(req),
    passwordHash: await bcrypt.hash(req.body.password, 10),
    mobileVerified: true,
  });

  const staffRole = (req.body.staffRole ?? "cashier") as ShopStaffRole;
  const staff = await ShopStaff.create({
    shopId: shopId(req),
    userId: user._id,
    staffRole,
    permissions: req.body.permissions ?? staffRolePermissions[staffRole],
    permissionsVersion: 2,
  });

  res.status(201).json({
    success: true,
    data: staff,
  });
}

// Update staff permissions and account status
export async function updateStaff(req: Request, res: Response) {
  if (req.auth?.role !== "shop_owner") {
    throw forbidden("Only the shop owner can manage staff");
  }

  const staff = await ShopStaff.findOne({
    _id: req.params.id,
    shopId: shopId(req),
  });

  if (!staff) {
    throw notFound("Staff member not found");
  }

  const {
    permissions,
    status,
    name,
    email,
    mobile,
    password,
  } = req.body;
  const staffRole = req.body.staffRole as ShopStaffRole | undefined;
  const user = await User.findOne({
    _id: staff.userId,
    shopId: shopId(req),
    role: "shop_staff",
  });
  if (!user) throw notFound("Staff user account not found");

  if (permissions !== undefined) {
    if (
      !Array.isArray(permissions) ||
      permissions.some(
        (permission: unknown) =>
          typeof permission !== "string" ||
          !STAFF_PERMISSIONS.includes(
            permission as StaffPermission
          )
      )
    ) {
      throw forbidden("Invalid staff permissions");
    }

    staff.permissions = [
      ...new Set(permissions),
    ] as StaffPermission[];
    staff.permissionsVersion = 2;
  }

  if (
    status !== undefined &&
    status !== "active" &&
    status !== "inactive"
  ) {
    throw badRequest("Invalid staff status");
  }

  if (
    permissions === undefined &&
    status === undefined &&
    name === undefined &&
    email === undefined &&
    mobile === undefined &&
    password === undefined &&
    staffRole === undefined
  ) {
    throw badRequest("No staff updates were provided");
  }

  if (name !== undefined) user.name = name.trim();
  if (staffRole !== undefined) {
    staff.staffRole = staffRole;
    if (permissions === undefined) {
      staff.permissions = staffRolePermissions[staffRole];
      staff.permissionsVersion = 2;
    }
  }

  const nextEmail = email === undefined ? undefined : String(email).trim().toLowerCase();
  const nextMobile = mobile === undefined ? undefined : normalizeMobile(mobile);
  if (nextEmail !== undefined || nextMobile !== undefined) {
    const duplicate = await User.findOne({
      _id: { $ne: user._id },
      $or: [
        ...(nextEmail ? [{ email: nextEmail }] : []),
        ...(nextMobile ? [{ mobile: nextMobile }] : []),
      ],
    });
    if (duplicate) throw conflict("Email or mobile number is already in use");
    if (nextEmail !== undefined) user.email = nextEmail;
    if (nextMobile !== undefined) user.mobile = nextMobile;
  }

  if (password !== undefined) user.passwordHash = await bcrypt.hash(password, 10);
  if (status !== undefined) {
    user.status = status;
    staff.status = status;
  }

  await Promise.all([user.save(), staff.save()]);

  await writeAudit(
    req,
    "shop.staff.update",
    "ShopStaff",
    String(staff._id)
  );

  const updatedStaff = await ShopStaff.findById(staff._id)
    .populate("userId", "name email mobile status");

  res.json({
    success: true,
    data: updatedStaff,
  });
}

export async function deleteStaff(req: Request, res: Response) {
  if (req.auth?.role !== "shop_owner") {
    throw forbidden("Only the shop owner can remove staff");
  }

  const id = shopId(req);
  const staff = await ShopStaff.findOne({ _id: req.params.id, shopId: id });
  if (!staff) throw notFound("Staff member not found");

  const user = await User.findOne({
    _id: staff.userId,
    shopId: id,
    role: "shop_staff",
  });
  if (user) {
    user.status = "inactive";
    await user.save();
  }
  await staff.deleteOne();

  await writeAudit(req, "shop.staff.remove", "ShopStaff", String(staff._id));
  res.json({ success: true, data: { removed: true } });
}

// -----------------------------------------
// SHOP SETTINGS
// -----------------------------------------

export async function getSettings(req: Request, res: Response) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  if (!shop.shopCode) await shop.save();

  res.json({
    success: true,
    data: {
      shopId: String(shop._id),
      shopCode: shop.shopCode,
      name: shop.name,
      email: shop.email,
      mobile: shop.mobile,
      status: shop.status,
      openingHours: shop.openingHours ?? [],
      settings: shop.settings,
    },
  });
}

export async function updateSettings(
  req: Request,
  res: Response
) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  // Preserve existing opening-hours updates.
  if (req.body.openingHours !== undefined) {
    shop.openingHours = req.body.openingHours;
  }

  // Update only the supplied preference values.
  // Unchanged settings remain untouched.
  const incoming = req.body.settings;

  if (incoming) {
    const sections = ["notifications", "loyalty", "qr"] as const;

    for (const section of sections) {
      const values = incoming[section];

      if (!values) {
        continue;
      }

      for (const [key, value] of Object.entries(values)) {
        shop.set(
          `settings.${section}.${key}`,
          value
        );
      }
    }
  }

  await shop.save();

  await writeAudit(
    req,
    "shop.settings.update",
    "Shop",
    String(shop._id)
  );

  res.json({
    success: true,
    data: {
      shopId: String(shop._id),
      shopCode: shop.shopCode,
      name: shop.name,
      email: shop.email,
      mobile: shop.mobile,
      status: shop.status,
      openingHours: shop.openingHours ?? [],
      settings: shop.settings,
    },
  });
}

export async function regenerateShopCode(req: Request, res: Response) {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const shopCode = Array.from(
      { length: 10 },
      () => alphabet[randomInt(alphabet.length)]
    ).join("");
    try {
      const shop = await Shop.findOneAndUpdate(
        { _id: shopId(req) },
        { $set: { shopCode } },
        { new: true, runValidators: true }
      );
      if (!shop) throw notFound("Shop not found");

      await writeAudit(
        req,
        "shop.qr.regenerate",
        "Shop",
        String(shop._id)
      );
      res.json({
        success: true,
        data: { shopId: String(shop._id), shopCode: shop.shopCode },
      });
      return;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000 || attempt === 4) {
        throw error;
      }
    }
  }

  throw conflict("Unable to generate a unique shop code. Please try again.");
}
