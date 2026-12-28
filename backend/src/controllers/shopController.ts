
import { Request, Response } from "express";
import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { Shop } from "../models/Shop";
import { Offer } from "../models/Offer";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Reward } from "../models/Reward";
import { RewardRedemption } from "../models/RewardRedemption";
import { User } from "../models/User";
import {
  ShopStaff,
  STAFF_PERMISSIONS,
  StaffPermission,
} from "../models/ShopStaff";
import { QrSession } from "../models/QrSession";
import { Notification } from "../models/Notification";
import { notFound, conflict, forbidden } from "../utils/errors";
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

export async function dashboard(req: Request, res: Response) {
  const id = shopId(req);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const now = new Date();
  const period = req.query.period === "week" ? "week" : "month";
  const periodStart = period === "week"
    ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)))
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const shopObjectId = new Types.ObjectId(id);

  const customerIds = await LoyaltyCard.distinct("customerId", {
    shopId: id,
  });

  const todayIds = await LoyaltyTransaction.distinct("customerId", {
    shopId: id,
    createdAt: { $gte: start },
  });

  const [
    cards,
    activeOffers,
    stamps,
    rewardsAvailable,
    rewardsRedeemed,
    transactions,
    firstShopCustomers,
    activityRows,
  ] = await Promise.all([
    LoyaltyCard.countDocuments({ shopId: id }),
    Offer.countDocuments({ shopId: id, status: "active" }),
    LoyaltyTransaction.countDocuments({ shopId: id, type: "stamp" }),
    Reward.countDocuments({ shopId: id, status: "available" }),
    RewardRedemption.countDocuments({ shopId: id }),
    LoyaltyTransaction.find({ shopId: id, createdAt: { $gte: periodStart, $lte: now } })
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
      { $match: { shopId: shopObjectId, status: "completed", createdAt: { $gte: periodStart, $lte: now } } },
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
      stampsAwarded: stamps,
      rewardsAvailable,
      rewardsRedeemed,
      activity,
      recent: recentActivity,
      period,
    },
  });
}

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
    Notification.countDocuments({ userId, read: false }),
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
    { _id: req.params.id, userId: req.auth!.id },
    { $set: { read: true } },
    { new: true }
  );

  if (!notification) throw notFound("Notification not found");

  res.json({ success: true, data: notification });
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const result = await Notification.updateMany(
    { userId: req.auth!.id, read: false },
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
    filter.status = req.query.status;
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

  const ids = await LoyaltyCard.distinct("customerId", {
    shopId: shopId(req),
  });

  const filter: Record<string, unknown> = {
    _id: { $in: ids },
    role: "customer",
  };

  if (req.query.search) {
    const search = String(req.query.search);

    filter.$or = [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        mobile: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select("name mobile email status createdAt")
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

export async function listCards(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter = {
    shopId: shopId(req),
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

  const filter = {
    shopId: shopId(req),
  };

  const [items, total] = await Promise.all([
    RewardRedemption.find(filter)
      .sort({ redeemedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name mobile")
      .populate("offerId", "title"),

    RewardRedemption.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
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
      customer:
        (row.customerId as unknown as { name?: string })?.name ??
        "",

      mobile:
        (row.customerId as unknown as { mobile?: string })
          ?.mobile ?? "",

      offer:
        (row.offerId as unknown as { title?: string })?.title ??
        "",

      redeemedAt: row.redeemedAt.toISOString(),
      transactionId: row.transactionId,
    }));
  }

  if (type === "customers") {
    const ids = await LoyaltyCard.distinct("customerId", {
      shopId: id,
    });

    const users = await User.find({
      _id: { $in: ids },
    });

    return users.map((user) => ({
      name: user.name,
      mobile: user.mobile,
      status: user.status,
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

  const rows = await shopReportRows(shopId(req), type);

  await sendExport(
    res,
    format,
    `shop-${type}`,
    rows
  );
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
  }).populate("userId", "name email mobile status");

  res.json({
    success: true,
    data: staff,
  });
}

export async function createStaff(req: Request, res: Response) {
  if (req.auth?.role !== "shop_owner") {
    throw forbidden("Only the shop owner can add staff");
  }

  const email = String(req.body.email).toLowerCase();
  const mobile = normalizeMobile(req.body.mobile);

  if (await User.findOne({ email })) {
    throw conflict("Email is already in use");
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

  const staff = await ShopStaff.create({
    shopId: shopId(req),
    userId: user._id,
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

  const { permissions, status } = req.body;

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
  }

  if (
    status !== undefined &&
    status !== "active" &&
    status !== "inactive"
  ) {
    throw forbidden("Invalid staff status");
  }

  if (permissions === undefined && status === undefined) {
    throw forbidden("No staff updates were provided");
  }

  if (status !== undefined) {
    const user = await User.findById(staff.userId);

    if (!user) {
      throw notFound("Staff user account not found");
    }

    user.status = status;
    staff.status = status;

    await Promise.all([
      user.save(),
      staff.save(),
    ]);
  } else {
    await staff.save();
  }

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

// -----------------------------------------
// SHOP SETTINGS
// -----------------------------------------

export async function getSettings(req: Request, res: Response) {
  const shop = await Shop.findById(shopId(req));

  if (!shop) {
    throw notFound("Shop not found");
  }

  res.json({
    success: true,
    data: {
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
      status: shop.status,
      openingHours: shop.openingHours ?? [],
      settings: shop.settings,
    },
  });
}
