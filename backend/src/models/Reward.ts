import mongoose, { Schema, Types } from "mongoose";

export interface IReward {
  _id: Types.ObjectId;
  customerId: Types.ObjectId;
  shopId: Types.ObjectId;
  offerId: Types.ObjectId;
  cardId: Types.ObjectId;
  cycle: number;
  title: string;
  description: string;
  quantity: number;
  status: "available" | "redeemed" | "expired";
  unlockedAt: Date;
  redeemedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IReward>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer", required: true },
    cardId: { type: Schema.Types.ObjectId, ref: "LoyaltyCard", required: true },
    cycle: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    quantity: { type: Number, default: 1 },
    status: { type: String, enum: ["available", "redeemed", "expired"], default: "available", index: true },
    unlockedAt: { type: Date, default: Date.now },
    redeemedAt: Date,
    expiresAt: Date,
  },
  { timestamps: true }
);

schema.index({ cardId: 1, cycle: 1 }, { unique: true });
schema.index({ customerId: 1, status: 1 });

export const Reward = mongoose.model<IReward>("Reward", schema);
