import mongoose, { Schema, Types } from "mongoose";

export type SubscriptionTransactionStatus =
  | "pending"
  | "authorized"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export interface ISubscriptionTransaction {
  transactionId: string;
  shopId: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  planId: Types.ObjectId;
  planName: string;
  orderId?: string;
  paymentId?: string;
  amount: number;
  currency: string;
  status: SubscriptionTransactionStatus;
  attemptNumber: number;
  method?: string;
  failureReason?: string;
  invoiceNumber?: string;
  billingPeriodStart?: Date;
  billingPeriodEnd?: Date;
  paidAt?: Date;
  isRenewal: boolean;
  webhookEventIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ISubscriptionTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    subscriptionId: { type: Schema.Types.ObjectId, ref: "ShopSubscription", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "SubscriptionPlan", required: true },
    planName: { type: String, required: true, trim: true },
    orderId: { type: String, index: true },
    paymentId: { type: String, unique: true, sparse: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    status: {
      type: String,
      enum: ["pending", "authorized", "paid", "failed", "cancelled", "refunded"],
      required: true,
      index: true,
    },
    attemptNumber: { type: Number, required: true, default: 1, min: 1 },
    method: { type: String, trim: true },
    failureReason: { type: String, trim: true, maxlength: 500 },
    invoiceNumber: { type: String, unique: true, sparse: true, index: true },
    billingPeriodStart: Date,
    billingPeriodEnd: Date,
    paidAt: Date,
    isRenewal: { type: Boolean, default: false },
    webhookEventIds: { type: [String], default: [] },
  },
  { timestamps: true },
);

schema.index({ shopId: 1, createdAt: -1 });
schema.index({ shopId: 1, status: 1, createdAt: -1 });

export const SubscriptionTransaction = mongoose.model<ISubscriptionTransaction>(
  "SubscriptionTransaction",
  schema,
);
