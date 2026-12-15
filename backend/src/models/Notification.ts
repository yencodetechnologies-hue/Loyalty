import mongoose, { Schema, Types } from "mongoose";

export interface INotification {
  userId: Types.ObjectId;
  shopId?: Types.ObjectId;
  type: string;
  title: string;
  body: string;
  read: boolean;
  data?: Record<string, unknown>;
  createdAt: Date;
}

const schema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop" },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    read: { type: Boolean, default: false },
    data: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

schema.index({ userId: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>("Notification", schema);
