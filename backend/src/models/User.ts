
import mongoose, { Schema, Types } from "mongoose";

export type UserRole = "super_admin" | "shop_owner" | "shop_staff" | "customer";
export type UserStatus = "active" | "inactive" | "pending" | "deletion_requested";

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  mobile?: string;
  email?: string;
  city?: string;
  birthday?: Date;
  passwordHash?: string;
  role: UserRole;
  status: UserStatus;
  profileImage?: string;
  shopId?: Types.ObjectId;
  fcmTokens: string[];
  refreshTokenHashes: string[];
  inviteTokenHash?: string;
  inviteExpiresAt?: Date;
  notificationSettings: {
    offers: boolean;
    stamps: boolean;
    rewards: boolean;
    expiry: boolean;
  };
  privacySettings: {
    showNameToShops: boolean;
    marketing: boolean;
  };
  deletionRequestedAt?: Date;
  mobileVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    mobile: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    birthday: {
      type: Date,
    },
    passwordHash: {
      type: String,
    },
    role: {
      type: String,
      enum: ["super_admin", "shop_owner", "shop_staff", "customer"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "deletion_requested"],
      default: "active",
      index: true,
    },
    profileImage: String,
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      index: true,
    },
    fcmTokens: {
      type: [String],
      default: [],
    },
    refreshTokenHashes: {
      type: [String],
      default: [],
    },
    inviteTokenHash: String,
    inviteExpiresAt: Date,
    notificationSettings: {
      offers: { type: Boolean, default: true },
      stamps: { type: Boolean, default: true },
      rewards: { type: Boolean, default: true },
      expiry: { type: Boolean, default: true },
    },
    privacySettings: {
      showNameToShops: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
    deletionRequestedAt: Date,
    mobileVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.index(
  { mobile: 1, role: 1 },
  {
    unique: true,
    partialFilterExpression: { mobile: { $type: "string" } },
  }
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { email: { $type: "string" } },
  }
);

export const User = mongoose.model<IUser>("User", userSchema);
