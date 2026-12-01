import "server-only";
import { AUDIT_PAGE, AUDIT_SORTS, auditOptions, searchAudit, type AuditFilters, type AuditSort } from "@/server/audit-log";
import type { Ctx } from "@/server/context";
import { isoParam, one, type Params } from "@/server/loader";

const text = (v: Params[string]) => one(v)?.trim() ?? "";

export async function loadAudit(ctx: Ctx, q: Params) {
  const sort = text(q.sort) as AuditSort;
  const filters: AuditFilters = {
    category: text(q.category),
    entity: text(q.entity),
    actor: text(q.actor),
    action: text(q.action),
    from: isoParam(q.from) ?? "",
    to: isoParam(q.to) ?? "",
    q: text(q.q),
    sort: AUDIT_SORTS.includes(sort) ? sort : "at",
    dir: text(q.dir) === "asc" ? "asc" : "desc",
  };
  const page = Math.max(1, Number.parseInt(text(q.page), 10) || 1);
  const [result, options] = await Promise.all([searchAudit(ctx, filters, page), auditOptions(ctx)]);
  return { filters, page, pageSize: AUDIT_PAGE, total: result.total, rows: result.rows, options };
}
