import mongoose, { Schema } from "mongoose";

export interface ISubscriptionPlan {
  name: string;
  description: string;
  priceMonthly: number;
  trialDays: number;
  currency: string;
  features: string[];
  entitlements: string[];
  active: boolean;
  razorpayPlanId?: string;
}

const schema = new Schema<ISubscriptionPlan>(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    priceMonthly: { type: Number, default: 0 },
    trialDays: { type: Number, default: 0, min: 0, max: 365 },
    currency: { type: String, default: "INR" },
    features: { type: [String], default: [] },
    entitlements: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    razorpayPlanId: { type: String, trim: true, index: true },
  },
  { timestamps: true }
);

export const SubscriptionPlan = mongoose.model<ISubscriptionPlan>("SubscriptionPlan", schema);
