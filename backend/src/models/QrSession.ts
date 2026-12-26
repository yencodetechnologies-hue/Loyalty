import mongoose, { Schema, Types } from "mongoose";

export interface IQrSession {
  jti: string;
  customerId: Types.ObjectId;
  offerId?: Types.ObjectId;
  expiresAt: Date;
  consumed: boolean;
  verifiedByShopId?: Types.ObjectId;
  verifiedAt?: Date;
  scanTicketJti?: string;
}

const schema = new Schema<IQrSession>(
  {
    jti: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer", index: true },
    expiresAt: { type: Date, required: true },
    consumed: { type: Boolean, default: false },
    verifiedByShopId: { type: Schema.Types.ObjectId, ref: "Shop" },
    verifiedAt: Date,
    scanTicketJti: String,
  },
  { timestamps: true }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const QrSession = mongoose.model<IQrSession>("QrSession", schema);
