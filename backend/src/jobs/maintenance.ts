import { Offer } from "../models/Offer";
import { Reward } from "../models/Reward";
import { User } from "../models/User";
import { LoyaltyCard } from "../models/LoyaltyCard";
import { notifyUser } from "../services/notifications";

export async function runMaintenance() {
  const now = new Date();
  await Offer.updateMany({ expiryDate: { $lt: now }, status: "active" }, { $set: { status: "expired" } });
  await Reward.updateMany({ status: "available", expiresAt: { $lt: now } }, { $set: { status: "expired" } });

  const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const expiring = await Offer.find({ status: "active", expiryDate: { $gte: now, $lte: soon } });
  for (const offer of expiring) {
    const customers = await LoyaltyCard.distinct("customerId", { offerId: offer._id });
    for (const customerId of customers) {
      const user = await User.findById(customerId);
      if (!user) continue;
      await notifyUser({
        userId: String(customerId),
        shopId: String(offer.shopId),
        type: "offer_expiry",
        title: "Offer expiring soon",
        body: `${offer.title} expires on ${offer.expiryDate.toDateString()}.`,
        preference: "expiry",
      });
    }
  }
}

export function startJobs() {
  const hour = 60 * 60 * 1000;
  setInterval(() => {
    runMaintenance().catch((error) => console.error("Maintenance job failed", error));
  }, hour).unref();
}
