import mongoose, { Schema, Types } from "mongoose";

export interface IShopCustomer {
  shopId: Types.ObjectId;
  customerId: Types.ObjectId;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IShopCustomer>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

schema.index({ shopId: 1, customerId: 1 }, { unique: true });
schema.index({ shopId: 1, status: 1 });

export const ShopCustomer = mongoose.model<IShopCustomer>("ShopCustomer", schema);
