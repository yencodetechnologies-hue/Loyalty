
import mongoose, { Schema, Types } from "mongoose";

export const STAFF_PERMISSIONS = [
  "scan",
  "redeem",
  "view_customers",
  "view_transactions",
  "manage_offers",
  "view_reports",
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export interface IShopStaff {
  shopId: Types.ObjectId;
  userId: Types.ObjectId;
  permissions: StaffPermission[];
  status: "active" | "inactive";
}

const schema = new Schema<IShopStaff>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    permissions: {
      type: [String],
      enum: STAFF_PERMISSIONS,
      default: ["scan", "redeem"],
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

schema.index({ shopId: 1, userId: 1 }, { unique: true });

export const ShopStaff = mongoose.model<IShopStaff>(
  "ShopStaff",
  schema
);
