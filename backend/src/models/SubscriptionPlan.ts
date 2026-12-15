import mongoose, { Schema } from "mongoose";

export interface ISubscriptionPlan {
  name: string;
  description: string;
  priceMonthly: number;
  currency: string;
  features: string[];
  active: boolean;
}

const schema = new Schema<ISubscriptionPlan>(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    priceMonthly: { type: Number, default: 0 },
    currency: { type: String, default: "INR" },
    features: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const SubscriptionPlan = mongoose.model<ISubscriptionPlan>("SubscriptionPlan", schema);
