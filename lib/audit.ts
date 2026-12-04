import type { Types } from "mongoose";
import { AuditLog } from "@/models/AuditLog";

type AuditInput = {
  action: string;
  actor?: Types.ObjectId | string | null;
  actorRole?: string;
  entityType?: string;
  entityId?: string | Types.ObjectId;
  meta?: Record<string, unknown>;
  ip?: string;
};

/** Writes an audit entry. Never throws — auditing must not break the request. */
export async function audit(input: AuditInput) {
  try {
    await AuditLog.create({
      action: input.action,
      actor: input.actor ?? undefined,
      actorRole: input.actorRole ?? (input.actor ? "USER" : "SYSTEM"),
      entityType: input.entityType ?? "",
      entityId: input.entityId ? String(input.entityId) : "",
      meta: input.meta ?? {},
      ip: input.ip ?? "",
    });
  } catch (err) {
    console.error("[lucous:audit] failed to write audit log", input.action, err);
  }
}
