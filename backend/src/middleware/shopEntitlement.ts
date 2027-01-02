import { Request, Response, NextFunction } from "express";
import { ShopSubscription } from "../models/ShopSubscription";
import { forbidden } from "../utils/errors";

export function requireShopEntitlement(entitlement: string, onlyWhenFile = false) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (onlyWhenFile && !req.file) return next();
    const shopId = req.auth?.shopId;
    const subscription = shopId
      ? await ShopSubscription.findOne({
          shopId,
          $or: [
            {
              status: { $in: ["authenticated", "active"] },
              $or: [
                { currentPeriodEnd: { $exists: false } },
                { currentPeriodEnd: null },
                { currentPeriodEnd: { $gt: new Date() } },
              ],
            },
            {
              status: "cancelled",
              cancelAtCycleEnd: true,
              currentPeriodEnd: { $gt: new Date() },
            },
          ],
        }).sort({ createdAt: -1 })
      : null;
    if (!subscription?.entitlements.includes(entitlement)) {
      return next(forbidden("This feature is not included in your active plan. Choose a plan that includes it to continue."));
    }
    return next();
  };
}
