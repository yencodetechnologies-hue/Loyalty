import mongoose, { Schema } from "mongoose";

export interface IOtpChallenge {
  mobile: string;
  purpose: "login" | "register" | "change_mobile" | "password_reset";
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumed: boolean;
  userId?: string;
}

const schema = new Schema<IOtpChallenge>(
  {
    mobile: { type: String, required: true, index: true },
    purpose: { type: String, enum: ["login", "register", "change_mobile", "password_reset"], required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    consumed: { type: Boolean, default: false },
    userId: String,
  },
  { timestamps: true }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });
schema.index({ mobile: 1, purpose: 1, createdAt: -1 });

export const OtpChallenge = mongoose.model<IOtpChallenge>("OtpChallenge", schema);
