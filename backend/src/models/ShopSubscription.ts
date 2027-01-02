import mongoose, { Schema, Types } from "mongoose";

export type ShopSubscriptionStatus =
  | "created"
  | "authenticated"
  | "active"
  | "past_due"
  | "cancelled"
  | "completed"
  | "expired"
  | "failed";

export interface IShopSubscription {
  shopId: Types.ObjectId;
  ownerId: Types.ObjectId;
  planId: Types.ObjectId;
  planName: string;
  amountMonthly: number;
  currency: string;
  entitlements: string[];
  gateway: "razorpay" | "free" | "admin";
  gatewayPlanId?: string;
  gatewayOrderId?: string;
  gatewaySubscriptionId?: string;
  gatewayPaymentId?: string;
  trialShopId?: Types.ObjectId;
  status: ShopSubscriptionStatus;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtCycleEnd: boolean;
  webhookEventIds: string[];
  charges: Array<{
    paymentId: string;
    amount: number;
    currency: string;
    status: "paid";
    paidAt: Date;
  }>;
}

const chargeSchema = new Schema(
  {
    paymentId: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    status: { type: String, enum: ["paid"], required: true },
    paidAt: { type: Date, required: true },
  },
  { _id: false },
);

const schema = new Schema<IShopSubscription>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "SubscriptionPlan", required: true },
    planName: { type: String, required: true, trim: true },
    amountMonthly: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "INR" },
    entitlements: { type: [String], default: [] },
    gateway: { type: String, enum: ["razorpay", "free", "admin"], required: true },
    gatewayPlanId: { type: String, trim: true },
    gatewayOrderId: { type: String, trim: true },
    gatewaySubscriptionId: { type: String, trim: true, sparse: true, unique: true },
    gatewayPaymentId: { type: String, trim: true },
    trialShopId: { type: Schema.Types.ObjectId, ref: "Shop", sparse: true, unique: true },
    status: {
      type: String,
      enum: ["created", "authenticated", "active", "past_due", "cancelled", "completed", "expired", "failed"],
      required: true,
      index: true,
    },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtCycleEnd: { type: Boolean, default: false },
    webhookEventIds: { type: [String], default: [] },
    charges: { type: [chargeSchema], default: [] },
  },
  { timestamps: true },
);

schema.index({ shopId: 1, createdAt: -1 });

export const ShopSubscription = mongoose.model<IShopSubscription>("ShopSubscription", schema);
