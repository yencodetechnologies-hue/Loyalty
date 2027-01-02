
import { Offer } from "../models/Offer";
import { Reward } from "../models/Reward";
import { User } from "../models/User";
import { Shop } from "../models/Shop";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { Notification } from "../models/Notification";
import { expireEndedSubscriptions } from "../services/subscriptionLifecycle";
import {
  notifyUser,
  notifyShopOwner,
} from "../services/notifications";

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

async function sendOfferExpiryNotifications() {
  const now = new Date();
  const soon = new Date(now.getTime() + THREE_DAYS);

  const expiringOffers = await Offer.find({
    status: "active",
    expiryDate: { $gte: now, $lte: soon },
  });

  for (const offer of expiringOffers) {
    const shopId = String(offer.shopId);

    await notifyShopOwner({
      shopId,
      preference: "offerExpiry",
      type: "offer_expiry",
      title: "Offer expiring soon",
      body: `${offer.title} expires on ${offer.expiryDate.toDateString()}.`,
      data: {
        offerId: String(offer._id),
      },
      dedupeKey: `offer-expiry:${offer._id}`,
    });

    const customers = await LoyaltyCard.distinct("customerId", {
      offerId: offer._id,
      shopId: offer.shopId,
    });

    for (const customerId of customers) {
      const user = await User.findById(customerId);

      if (!user) continue;

      const dedupeKey = `offer-expiry:${offer._id}:${customerId}`;

      const alreadyNotified = await Notification.findOne({
        userId: customerId,
        shopId: offer.shopId,
        type: "offer_expiry",
        "data.dedupeKey": dedupeKey,
      });

      if (alreadyNotified) continue;

      await notifyUser({
        userId: String(customerId),
        shopId,
        type: "offer_expiry",
        title: "Offer expiring soon",
        body: `${offer.title} expires on ${offer.expiryDate.toDateString()}.`,
        preference: "expiry",
        data: {
          offerId: String(offer._id),
          dedupeKey,
        },
      });
    }
  }
}

async function sendDailySummaries() {
  const now = new Date();

  const dayKey = now.toISOString().slice(0, 10);

  const yesterdayStart = new Date(now);
  yesterdayStart.setUTCDate(yesterdayStart.getUTCDate() - 1);
  yesterdayStart.setUTCHours(0, 0, 0, 0);

  const yesterdayEnd = new Date(now);
  yesterdayEnd.setUTCHours(0, 0, 0, 0);

  const shops = await Shop.find({ status: "active" });

  for (const shop of shops) {
    const shopId = String(shop._id);

    if (shop.settings?.notifications?.dailySummary !== true) {
      continue;
    }

    const dedupeKey = `daily-summary:${shopId}:${dayKey}`;

    const alreadySent = await Notification.findOne({
      userId: shop.ownerId,
      shopId: shop._id,
      type: "daily_summary",
      "data.dedupeKey": dedupeKey,
    });

    if (alreadySent) continue;

    const [newCustomers, stamps, redemptions] = await Promise.all([
      LoyaltyCard.distinct("customerId", {
        shopId: shop._id,
        createdAt: {
          $gte: yesterdayStart,
          $lt: yesterdayEnd,
        },
      }),

      LoyaltyTransaction.countDocuments({
        shopId: shop._id,
        type: "stamp",
        status: "completed",
        createdAt: {
          $gte: yesterdayStart,
          $lt: yesterdayEnd,
        },
      }),

      LoyaltyTransaction.countDocuments({
        shopId: shop._id,
        type: "redemption",
        status: "completed",
        createdAt: {
          $gte: yesterdayStart,
          $lt: yesterdayEnd,
        },
      }),
    ]);

    await notifyShopOwner({
      shopId,
      preference: "dailySummary",
      type: "daily_summary",
      title: "Your daily shop summary",
      body:
        `Yesterday: ${newCustomers.length} new customers, ` +
        `${stamps} stamps awarded and ${redemptions} rewards redeemed.`,
      data: {
        date: dayKey,
        newCustomers: newCustomers.length,
        stamps,
        redemptions,
      },
      dedupeKey,
    });
  }
}

export async function runMaintenance() {
  const now = new Date();

  await expireEndedSubscriptions(undefined, now);

  await Offer.updateMany(
    {
      expiryDate: { $lt: now },
      status: "active",
    },
    {
      $set: { status: "expired" },
    }
  );

  await Reward.updateMany(
    {
      status: "available",
      expiresAt: { $lt: now },
    },
    {
      $set: { status: "expired" },
    }
  );

  await sendOfferExpiryNotifications();
  await sendDailySummaries();
}

export function startJobs() {
  const hour = 60 * 60 * 1000;

  setInterval(() => {
    runMaintenance().catch((error) => {
      console.error("Maintenance job failed", error);
    });
  }, hour).unref();
}
