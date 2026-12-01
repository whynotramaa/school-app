import "server-only";
import { AUDIT_PAGE, auditOptions, searchAudit } from "@/server/audit-log";
import type { Ctx } from "@/server/context";
import { isoParam, one, type Params } from "@/server/loader";

const text = (v: Params[string]) => one(v)?.trim() ?? "";

export async function loadAudit(ctx: Ctx, q: Params) {
  const filters = { entity: text(q.entity), actor: text(q.actor), action: text(q.action), from: isoParam(q.from) ?? "", to: isoParam(q.to) ?? "", q: text(q.q) };
  const page = Math.max(1, Number.parseInt(text(q.page), 10) || 1);
  const [result, options] = await Promise.all([searchAudit(ctx, filters, page), auditOptions(ctx)]);
  return { filters, page, pageSize: AUDIT_PAGE, total: result.total, rows: result.rows, options };
}
