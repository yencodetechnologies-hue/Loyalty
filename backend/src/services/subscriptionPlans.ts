import { SubscriptionPlan } from "../models/SubscriptionPlan";

const premiumEntitlements = ["staff_management", "report_exports", "offer_images"];

export async function ensureDefaultSubscriptionPlans() {
  const defaults = [
    {
      name: "Free Trial",
      description: "Try all premium features free for 30 days.",
      priceMonthly: 0,
      currency: "INR",
      trialDays: 30,
      features: ["30-day free trial", "Staff management", "Report exports", "Offer images"],
      entitlements: premiumEntitlements,
      active: true,
    },
    {
      name: "Premium",
      description: "Full loyalty tools for your shop.",
      priceMonthly: 9000,
      currency: "INR",
      trialDays: 0,
      features: ["Staff management", "Report exports", "Offer images"],
      entitlements: premiumEntitlements,
      active: true,
    },
  ];

  for (const plan of defaults) {
    try {
      await SubscriptionPlan.updateOne(
        { name: plan.name },
        { $setOnInsert: plan },
        { upsert: true },
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }
}
