import "server-only";
import { db, type Tx } from "@/db";
import { auditLog } from "@/db/schema";
import { auditEvent } from "@campus/core/audit";
import type { Ctx } from "@/server/context";

const audited = new WeakSet<object>();

export function audit(tx: Tx, ctx: Ctx, entity: string, entityId: string, action: string, before: unknown, after: unknown) {
  audited.add(ctx);
  return tx.insert(auditLog).values({ schoolId: ctx.schoolId, actorId: ctx.userId, entity, entityId, action, before, after });
}

const ID_KEYS = ["id", "studentId", "staffId", "tripId", "invoiceId", "paymentId", "examId", "sectionId", "noticeId", "threadId", "slotId", "routeId", "albumId", "applicationId"];

function clean(value: unknown, depth = 0): unknown {
  if (typeof File !== "undefined" && value instanceof File) return `${value.name} (${Math.round(value.size / 1024)} KB)`;
  if (typeof value === "string") return value.length > 400 ? `${value.slice(0, 400)}…` : value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.length > 40 ? [...value.slice(0, 40).map((v) => clean(v, depth + 1)), `+${value.length - 40} more`] : value.map((v) => clean(v, depth + 1));
  if (value && typeof value === "object") return depth > 3 ? "…" : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v, depth + 1)]));
  return value;
}

function targetId(name: string, input: unknown, result: unknown) {
  if (name.includes(".export")) return name;
  if (typeof result === "string" && result.length <= 64) return result;
  const fromResult = result && typeof result === "object" && "id" in result && typeof result.id === "string" ? result.id : null;
  if (fromResult) return fromResult;
  const fields = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const key = ID_KEYS.find((k) => typeof fields[k] === "string" && fields[k]);
  return key ? String(fields[key]) : "";
}

export async function recordAction(ctx: Ctx, name: string, input: unknown, result: unknown) {
  if (audited.has(ctx)) return;
  const [entity, action] = auditEvent(name);
  try {
    await db.insert(auditLog).values({ schoolId: ctx.schoolId, actorId: ctx.userId, entity, entityId: targetId(name, input, result), action, before: null, after: { ...(clean(input) as object), via: name } });
  } catch (error) {
    console.error("audit write failed", name, error);
  }
}
