import { Request } from "express";
import { AuditLog } from "../models/AuditLog";

export async function writeAudit(
  req: Request | null,
  action: string,
  entity: string,
  entityId?: string,
  metadata?: Record<string, unknown>,
  shopId?: string
) {
  await AuditLog.create({
    actorId: req?.auth?.id,
    actorRole: req?.auth?.role,
    action,
    entity,
    entityId,
    shopId: shopId ?? req?.auth?.shopId,
    metadata,
    ip: req?.ip,
  });
}
