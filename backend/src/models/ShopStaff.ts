import mongoose, { Schema, Types } from "mongoose";

export interface IShopStaff {
  shopId: Types.ObjectId;
  userId: Types.ObjectId;
  permissions: string[];
  status: "active" | "inactive";
}

const schema = new Schema<IShopStaff>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    permissions: { type: [String], default: ["scan", "redeem"] },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

schema.index({ shopId: 1, userId: 1 }, { unique: true });

export const ShopStaff = mongoose.model<IShopStaff>("ShopStaff", schema);
