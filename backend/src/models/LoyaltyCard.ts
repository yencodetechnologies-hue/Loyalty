import mongoose, { Schema, Types } from "mongoose";

export interface ILoyaltyCard {
  _id: Types.ObjectId;
  customerId: Types.ObjectId;
  shopId: Types.ObjectId;
  offerId: Types.ObjectId;
  currentStamps: number;
  spendProgress: number;
  cycle: number;
  lifetimeStamps: number;
  status: "active" | "completed";
  lastStampAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ILoyaltyCard>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer", required: true, index: true },
    currentStamps: { type: Number, default: 0, min: 0 },
    spendProgress: { type: Number, default: 0, min: 0 },
    cycle: { type: Number, default: 1, min: 1 },
    lifetimeStamps: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["active", "completed"], default: "active" },
    lastStampAt: Date,
  },
  { timestamps: true }
);

schema.index({ customerId: 1, shopId: 1, offerId: 1 }, { unique: true });
schema.index({ shopId: 1, updatedAt: -1 });

export const LoyaltyCard = mongoose.model<ILoyaltyCard>("LoyaltyCard", schema);
