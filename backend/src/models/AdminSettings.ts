import mongoose, { Schema } from "mongoose";

export interface IAdminSettings {
  key: string;
  brandName: string;
  supportEmail: string;
  supportPhone: string;
  qrTtlSeconds: number;
  maintenanceMode: boolean;
  defaultCountry: string;
}

const schema = new Schema<IAdminSettings>(
  {
    key: { type: String, default: "platform", unique: true },
    brandName: { type: String, default: "Loyalty Rewards" },
    supportEmail: { type: String, default: "support@loyalty.local" },
    supportPhone: { type: String, default: "" },
    qrTtlSeconds: { type: Number, default: 60 },
    maintenanceMode: { type: Boolean, default: false },
    defaultCountry: { type: String, default: "India" },
  },
  { timestamps: true }
);

export const AdminSettings = mongoose.model<IAdminSettings>("AdminSettings", schema);
