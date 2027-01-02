import mongoose, { Schema, Types } from "mongoose";

export interface IRewardRedemption {
  rewardId: Types.ObjectId;
  customerId: Types.ObjectId;
  shopId: Types.ObjectId;
  offerId: Types.ObjectId;
  actorId: Types.ObjectId;
  transactionId: string;
  redeemedAt: Date;
}

const schema = new Schema<IRewardRedemption>(
  {
    rewardId: { type: Schema.Types.ObjectId, ref: "Reward", required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer", required: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    transactionId: { type: String, required: true },
    redeemedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

schema.index({ shopId: 1, redeemedAt: -1 });

export const RewardRedemption = mongoose.model<IRewardRedemption>("RewardRedemption", schema);
