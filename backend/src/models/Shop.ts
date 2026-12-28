
import mongoose, { Schema, Types } from "mongoose";
import { randomInt } from "crypto";

export type ShopStatus = "active" | "inactive" | "pending" | "rejected";

export interface OpeningHour {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface ShopSettings {
  notifications: {
    newCustomer: boolean;
    rewardRedeemed: boolean;
    offerExpiry: boolean;
    dailySummary: boolean;
  };
  loyalty: {
    requirePurchaseConfirmation: boolean;
    allowRewardRedemption: boolean;
    showRewardDetailsToStaff: boolean;
    autoResetAfterRedemption: boolean;
    minimumPurchaseAmount: number;
  };
  qr: {
    tokenValidityMinutes: number;
  };
}

export interface IShop {
  _id: Types.ObjectId;
  name: string;
  shopCode?: string;
  ownerName: string;
  ownerId: Types.ObjectId;
  mobile: string;
  email: string;
  category: string;
  address: string;
  city: string;
  state: string;
  country: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  logo?: string;
  description: string;
  status: ShopStatus;
  openingHours: OpeningHour[];
  settings: ShopSettings;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const openingHourSchema = new Schema<OpeningHour>(
  {
    day: { type: String, required: true },
    open: { type: String, default: "09:00" },
    close: { type: String, default: "21:00" },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const shopSettingsSchema = new Schema<ShopSettings>(
  {
    notifications: {
      newCustomer: { type: Boolean, default: true },
      rewardRedeemed: { type: Boolean, default: true },
      offerExpiry: { type: Boolean, default: true },
      dailySummary: { type: Boolean, default: false },
    },
    loyalty: {
      requirePurchaseConfirmation: { type: Boolean, default: true },
      allowRewardRedemption: { type: Boolean, default: true },
      showRewardDetailsToStaff: { type: Boolean, default: true },
      autoResetAfterRedemption: { type: Boolean, default: false },
      minimumPurchaseAmount: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
    qr: {
      tokenValidityMinutes: {
        type: Number,
        default: 5,
        min: 1,
        max: 60,
      },
    },
  },
  { _id: false }
);

const shopSchema = new Schema<IShop>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    shopCode: { type: String, uppercase: true, trim: true, minlength: 10, maxlength: 10 },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      default: "India",
    },
    location: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
    },
    logo: String,
    description: {
      type: String,
      default: "",
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "rejected"],
      default: "pending",
      index: true,
    },
    openingHours: {
      type: [openingHourSchema],
      default: [],
    },
    settings: {
      type: shopSettingsSchema,
      default: () => ({}),
    },
    rejectionReason: String,
  },
  { timestamps: true }
);

shopSchema.index({ shopCode: 1 }, { unique: true, sparse: true });
shopSchema.pre("validate", async function () {
  if (this.shopCode) return;
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  do {
    code = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
  } while (await mongoose.models.Shop?.exists({ shopCode: code }));
  this.shopCode = code;
});

shopSchema.index({
  name: "text",
  city: "text",
  category: "text",
});

export const Shop = mongoose.model<IShop>("Shop", shopSchema);
