import "server-only";
import type { Tx } from "@/db";
import { auditLog } from "@/db/schema";
import type { Ctx } from "@/server/context";

export function audit(tx: Tx, ctx: Ctx, entity: string, entityId: string, action: string, before: unknown, after: unknown) {
  return tx.insert(auditLog).values({ schoolId: ctx.schoolId, actorId: ctx.userId, entity, entityId, action, before, after });
}
