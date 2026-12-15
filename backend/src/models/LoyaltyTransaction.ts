import mongoose, { Schema, Types } from "mongoose";

export type TransactionType = "stamp" | "redemption" | "adjustment";

export interface ILoyaltyTransaction {
  _id: Types.ObjectId;
  transactionId: string;
  idempotencyKey?: string;
  type: TransactionType;
  customerId: Types.ObjectId;
  shopId: Types.ObjectId;
  offerId: Types.ObjectId;
  cardId: Types.ObjectId;
  actorId: Types.ObjectId;
  stampsBefore: number;
  stampsAfter: number;
  stampsEarned: number;
  purchaseAmount?: number;
  rewardId?: Types.ObjectId;
  reason?: string;
  status: "completed" | "rejected";
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ILoyaltyTransaction>(
  {
    transactionId: { type: String, required: true, unique: true },
    idempotencyKey: { type: String },
    type: { type: String, enum: ["stamp", "redemption", "adjustment"], required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer", required: true, index: true },
    cardId: { type: Schema.Types.ObjectId, ref: "LoyaltyCard", required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stampsBefore: { type: Number, required: true },
    stampsAfter: { type: Number, required: true },
    stampsEarned: { type: Number, default: 0 },
    purchaseAmount: Number,
    rewardId: { type: Schema.Types.ObjectId, ref: "Reward" },
    reason: String,
    status: { type: String, enum: ["completed", "rejected"], default: "completed" },
  },
  { timestamps: true }
);

schema.index(
  { shopId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);
schema.index({ shopId: 1, createdAt: -1 });
schema.index({ customerId: 1, createdAt: -1 });

export const LoyaltyTransaction = mongoose.model<ILoyaltyTransaction>("LoyaltyTransaction", schema);
