import { ShopSubscription } from "../models/ShopSubscription";

export async function expireEndedSubscriptions(shopId?: string, now = new Date()) {
  return ShopSubscription.updateMany(
    {
      ...(shopId ? { shopId } : {}),
      status: { $in: ["authenticated", "active", "past_due", "cancelled"] },
      currentPeriodEnd: { $lte: now },
      $or: [
        { gateway: { $in: ["free", "admin"] } },
        { gatewaySubscriptionId: { $exists: false } },
        { cancelAtCycleEnd: true },
      ],
    },
    { $set: { status: "expired" } },
  );
}
