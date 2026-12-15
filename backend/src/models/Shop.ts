import mongoose, { Schema, Types } from "mongoose";

export type ShopStatus = "active" | "inactive" | "pending" | "rejected";

export interface OpeningHour {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface IShop {
  _id: Types.ObjectId;
  name: string;
  ownerName: string;
  ownerId: Types.ObjectId;
  mobile: string;
  email: string;
  category: string;
  address: string;
  city: string;
  state: string;
  country: string;
  logo?: string;
  description: string;
  status: ShopStatus;
  openingHours: OpeningHour[];
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const shopSchema = new Schema<IShop>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    ownerName: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    category: { type: String, required: true, trim: true, index: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: "India" },
    logo: String,
    description: { type: String, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "rejected"],
      default: "pending",
      index: true,
    },
    openingHours: {
      type: [
        {
          day: String,
          open: String,
          close: String,
          closed: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    rejectionReason: String,
  },
  { timestamps: true }
);

shopSchema.index({ name: "text", city: "text", category: "text" });

export const Shop = mongoose.model<IShop>("Shop", shopSchema);
