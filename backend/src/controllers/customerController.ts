
import { Request, Response } from "express";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { Offer } from "../models/Offer";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Reward } from "../models/Reward";
import { Notification } from "../models/Notification";
import { notFound, badRequest, conflict } from "../utils/errors";
import { normalizeMobile } from "../utils/crypto";
import { pageParams, pageResult } from "../utils/pagination";
import { createOtp, verifyOtp } from "../services/otp";
import { publicUploadPath } from "../middleware/upload";
import { presentCard } from "../services/loyalty";

export async function home(req: Request, res: Response) {
  const customerId = req.auth!.id;
  const user = await User.findById(customerId);

  if (!user) throw notFound("Customer not found");

  const cards = await LoyaltyCard.find({ customerId });

  const [rewards, offers, featured, recent, notifications] =
    await Promise.all([
      Reward.countDocuments({ customerId, status: "available" }),
      Offer.find({
        status: { $in: ["active", "expired"] },
      })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("shopId", "name logo category city status"),
      Shop.find({ status: "active" }).sort({ createdAt: -1 }).limit(6),
      LoyaltyTransaction.find({ customerId })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("shopId", "name")
        .populate("offerId", "title"),
      Notification.find({ userId: customerId })
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

  const points = cards.reduce(
    (sum, card) => sum + card.lifetimeStamps,
    0
  );

  res.json({
    success: true,
    data: {
      greetingName: user.name,
      totalPoints: points,
      loyaltyCards: await Promise.all(
        cards.map((card) => presentCard(String(card._id)))
      ),
      availableRewards: rewards,
      activeOffers: offers.filter((offer) => {
        const shop = offer.shopId as unknown as { status?: string };
        return shop?.status === "active";
      }),
      participatingShops: new Set(cards.map((card) => String(card.shopId))).size,
      featuredShops: featured,
      recentActivity: recent,
      notifications,
    },
  });
}

export async function listShops(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = { status: "active" };

  if (req.query.category) {
    filter.category = String(req.query.category);
  }

  if (req.query.search) {
    const search = String(req.query.search);

    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { city: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    Shop.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Shop.countDocuments(filter),
  ]);

  const activeOffers = await Offer.find({
    shopId: { $in: items.map((shop) => shop._id) },
    status: { $in: ["active", "inactive", "expired"] },
  }).select("shopId title description rewardDescription startDate expiryDate rewardType requiredStamps spendThreshold status terms");

  const offersByShop = new Map<string, typeof activeOffers>();
  for (const offer of activeOffers) {
    const id = String(offer.shopId);
    const current = offersByShop.get(id) ?? [];
    current.push(offer);
    offersByShop.set(id, current);
  }

  const categories = await Shop.distinct("category", {
    status: "active",
  });

  res.json({
    success: true,
    data: {
      ...pageResult(
        items.map((shop) => ({
          ...shop.toObject(),
          offers: offersByShop.get(String(shop._id)) ?? [],
        })),
        total,
        page,
        limit
      ),
      categories,
    },
  });
}

export async function getShopByCode(req: Request, res: Response) {
  const shop = await Shop.findOne({ shopCode: String(req.params.code).toUpperCase(), status: "active" }).select("_id");
  if (!shop) throw notFound("Shop code not found");
  res.json({ success: true, data: { shopId: String(shop._id) } });
}

export async function getShop(req: Request, res: Response) {
  const shop = await Shop.findOne({
    _id: req.params.id,
    status: "active",
  });

  if (!shop) throw notFound("Shop not found");

  const offers = await Offer.find({
    shopId: shop._id,
    status: { $in: ["active", "inactive", "expired"] },
  }).sort({ expiryDate: -1 });
  const cards = await LoyaltyCard.find({ customerId: req.auth!.id, shopId: shop._id }).select("offerId");

  res.json({
    success: true,
    data: { shop, offers, activatedOfferIds: cards.map((card) => String(card.offerId)) },
  });
}

export async function activateOffer(req: Request, res: Response) {
  const offer = await Offer.findById(req.params.id).populate("shopId", "status");
  const shop = offer?.shopId as unknown as { _id: unknown; status?: string } | undefined;
  const now = Date.now();
  if (!offer || offer.status !== "active" || offer.startDate.getTime() > now || offer.expiryDate.getTime() < now || shop?.status !== "active") {
    throw badRequest("This offer is not currently available to activate");
  }

  const existing = await LoyaltyCard.findOne({ customerId: req.auth!.id, shopId: offer.shopId, offerId: offer._id });
  const card = existing ?? await LoyaltyCard.create({
    customerId: req.auth!.id,
    shopId: offer.shopId,
    offerId: offer._id,
  });

  res.status(existing ? 200 : 201).json({ success: true, data: await presentCard(String(card._id)) });
}

export async function myCards(req: Request, res: Response) {
  const cards = await LoyaltyCard.find({
    customerId: req.auth!.id,
  }).sort({ updatedAt: -1 });

  const items = await Promise.all(
    cards.map((card) => presentCard(String(card._id)))
  );

  res.json({
    success: true,
    data: items.filter(Boolean),
  });
}

export async function cardHistory(req: Request, res: Response) {
  const card = await LoyaltyCard.findOne({
    _id: req.params.id,
    customerId: req.auth!.id,
  });

  if (!card) throw notFound("Loyalty card not found");

  const history = await LoyaltyTransaction.find({
    cardId: card._id,
  })
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    success: true,
    data: {
      card: await presentCard(String(card._id)),
      history,
    },
  });
}

export async function history(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter: Record<string, unknown> = {
    customerId: req.auth!.id,
  };

  if (req.query.type) {
    filter.type = req.query.type;
  }

  const [items, total] = await Promise.all([
    LoyaltyTransaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("shopId", "name")
      .populate("offerId", "title"),

    LoyaltyTransaction.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
  });
}

export async function myRewards(req: Request, res: Response) {
  const filter: Record<string, unknown> = {
    customerId: req.auth!.id,
  };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const rewards = await Reward.find(filter)
    .sort({ createdAt: -1 })
    .populate("shopId", "name")
    .populate("offerId", "title");

  res.json({
    success: true,
    data: rewards,
  });
}

// ==========================================
// CUSTOMER PROFILE
// ==========================================

export async function getProfile(req: Request, res: Response) {
  const user = await User.findById(req.auth!.id).select(
    "-passwordHash -refreshTokenHashes -inviteTokenHash"
  );

  if (!user) throw notFound("Customer not found");

  res.json({
    success: true,
    data: user,
  });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await User.findById(req.auth!.id);

  if (!user) throw notFound("Customer not found");

  if (req.body.name !== undefined) {
    user.name = req.body.name;
  }

  if (req.body.email !== undefined) {
    user.email = req.body.email || undefined;
  }

  if (req.body.city !== undefined) {
    user.city = req.body.city || undefined;
  }

  if (req.body.birthday !== undefined) {
    if (req.body.birthday === "") {
      user.birthday = undefined;
    } else {
      const birthday = new Date(req.body.birthday);

      if (Number.isNaN(birthday.getTime())) {
        throw badRequest("Invalid birthday");
      }

      user.birthday = birthday;
    }
  }

  if (req.file) {
    user.profileImage = publicUploadPath(req.file.filename);
  }

  await user.save();

  res.json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      city: user.city,
      birthday: user.birthday,
      profileImage: user.profileImage,
      mobileVerified: user.mobileVerified,
    },
  });
}

export async function updateSettings(req: Request, res: Response) {
  const user = await User.findById(req.auth!.id);

  if (!user) throw notFound("Customer not found");

  if (req.body.notificationSettings) {
    user.notificationSettings = {
      ...user.notificationSettings,
      ...req.body.notificationSettings,
    };
  }

  if (req.body.privacySettings) {
    user.privacySettings = {
      ...user.privacySettings,
      ...req.body.privacySettings,
    };
  }

  await user.save();

  res.json({
    success: true,
    data: {
      notificationSettings: user.notificationSettings,
      privacySettings: user.privacySettings,
    },
  });
}

export async function sendChangeMobileOtp(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);

  const taken = await User.findOne({
    mobile,
    role: "customer",
    _id: { $ne: req.auth!.id },
  });

  if (taken) {
    throw conflict("This mobile number is already registered");
  }

  const otp = await createOtp(mobile, "change_mobile", req.auth!.id);

  res.json({
    success: true,
    data: otp,
  });
}

export async function verifyChangeMobile(req: Request, res: Response) {
  const mobile = normalizeMobile(req.body.mobile);

  const challenge = await verifyOtp(
    mobile,
    "change_mobile",
    req.body.otp
  );

  if (
    challenge.userId &&
    challenge.userId !== req.auth!.id
  ) {
    throw badRequest("OTP does not belong to this account");
  }

  const taken = await User.findOne({
    mobile,
    role: "customer",
    _id: { $ne: req.auth!.id },
  });

  if (taken) {
    throw conflict("This mobile number is already registered");
  }

  const user = await User.findById(req.auth!.id);

  if (!user) throw notFound("Customer not found");

  user.mobile = mobile;
  user.mobileVerified = true;

  await user.save();

  res.json({
    success: true,
    data: { mobile: user.mobile },
  });
}

export async function requestDeletion(req: Request, res: Response) {
  const user = await User.findById(req.auth!.id);

  if (!user) throw notFound("Customer not found");

  user.status = "deletion_requested";
  user.deletionRequestedAt = new Date();

  await user.save();

  res.json({
    success: true,
    data: { status: user.status },
  });
}

export async function saveDeviceToken(req: Request, res: Response) {
  await User.updateOne(
    { _id: req.auth!.id },
    { $addToSet: { fcmTokens: req.body.token } }
  );

  res.json({
    success: true,
    data: { saved: true },
  });
}

// ==========================================
// CUSTOMER NOTIFICATIONS
// ==========================================

export async function listNotifications(req: Request, res: Response) {
  const { page, limit, skip } = pageParams(req);

  const filter = {
    userId: req.auth!.id,
  };

  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Notification.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: pageResult(items, total, page, limit),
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

export async function markAllNotificationsRead(req: Request, res: Response) {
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

export async function deleteNotification(req: Request, res: Response) {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.auth!.id,
  });

  if (!notification) {
    throw notFound("Notification not found");
  }

  res.json({
    success: true,
    data: {
      deleted: true,
    },
  });
}
