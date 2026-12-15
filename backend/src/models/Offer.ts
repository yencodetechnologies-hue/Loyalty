import mongoose, { Schema, Types } from "mongoose";

export type OfferStatus = "draft" | "active" | "inactive" | "expired";
export type RewardType = "stamps" | "spend";

export interface IOffer {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  title: string;
  description: string;
  image?: string;
  rewardType: RewardType;
  requiredStamps: number;
  spendThreshold: number;
  rewardDescription: string;
  rewardQuantity: number;
  startDate: Date;
  expiryDate: Date;
  maxRedemptions?: number;
  redemptionCount: number;
  terms: string;
  status: OfferStatus;
  repeatable: boolean;
  stampsPerPurchase: number;
  createdAt: Date;
  updatedAt: Date;
}

const offerSchema = new Schema<IOffer>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", maxlength: 2000 },
    image: String,
    rewardType: { type: String, enum: ["stamps", "spend"], default: "stamps" },
    requiredStamps: { type: Number, default: 5, min: 1, max: 100 },
    spendThreshold: { type: Number, default: 0, min: 0 },
    rewardDescription: { type: String, required: true, trim: true },
    rewardQuantity: { type: Number, default: 1, min: 1 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true, index: true },
    maxRedemptions: { type: Number, min: 1 },
    redemptionCount: { type: Number, default: 0 },
    terms: { type: String, default: "" },
    status: { type: String, enum: ["draft", "active", "inactive", "expired"], default: "active", index: true },
    repeatable: { type: Boolean, default: true },
    stampsPerPurchase: { type: Number, default: 1, min: 1, max: 1 },
  },
  { timestamps: true }
);

offerSchema.index({ shopId: 1, status: 1 });

export const Offer = mongoose.model<IOffer>("Offer", offerSchema);
