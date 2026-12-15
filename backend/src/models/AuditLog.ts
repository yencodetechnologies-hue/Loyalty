import mongoose, { Schema, Types } from "mongoose";

export interface IAuditLog {
  actorId?: Types.ObjectId;
  actorRole?: string;
  action: string;
  entity: string;
  entityId?: string;
  shopId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  ip?: string;
}

const schema = new Schema<IAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorRole: String,
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true },
    entityId: String,
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", index: true },
    metadata: { type: Schema.Types.Mixed },
    ip: String,
  },
  { timestamps: true }
);

schema.index({ createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>("AuditLog", schema);
