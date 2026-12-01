import "server-only";
import { and, asc, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, user } from "@/db/schema";
import type { Ctx } from "@/server/context";

export const AUDIT_PAGE = 50;

export type AuditFilters = { entity: string; actor: string; action: string; from: string; to: string; q: string };

const nepal = (iso: string, end: boolean) => new Date(`${iso}T${end ? "23:59:59.999" : "00:00:00"}+05:45`);

function where(ctx: Ctx, f: AuditFilters) {
  return and(
    eq(auditLog.schoolId, ctx.schoolId),
    f.entity ? eq(auditLog.entity, f.entity) : undefined,
    f.actor ? eq(auditLog.actorId, f.actor) : undefined,
    f.action ? eq(auditLog.action, f.action) : undefined,
    f.from ? gte(auditLog.at, nepal(f.from, false)) : undefined,
    f.to ? lte(auditLog.at, nepal(f.to, true)) : undefined,
    f.q ? sql`${auditLog.entityId} ilike ${`%${f.q.replace(/[\\%_]/g, "\\$&")}%`}` : undefined,
  );
}

export type Change = { key: string; from: string; to: string };

const show = (value: unknown) => (value === undefined ? "none" : typeof value === "string" ? value : JSON.stringify(value));

export function diff(before: unknown, after: unknown): Change[] {
  const a = (before && typeof before === "object" ? before : {}) as Record<string, unknown>;
  const b = (after && typeof after === "object" ? after : {}) as Record<string, unknown>;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]))
    .map((key) => ({ key, from: show(a[key]), to: show(b[key]) }));
}

export async function searchAudit(ctx: Ctx, filters: AuditFilters, page: number, limit = AUDIT_PAGE) {
  const filter = where(ctx, filters);
  const [rows, [total]] = await Promise.all([
    db
      .select({ id: auditLog.id, at: auditLog.at, actor: user.name, entity: auditLog.entity, entityId: auditLog.entityId, action: auditLog.action, before: auditLog.before, after: auditLog.after })
      .from(auditLog)
      .leftJoin(user, eq(auditLog.actorId, user.id))
      .where(filter)
      .orderBy(desc(auditLog.at), desc(auditLog.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ n: count() }).from(auditLog).where(filter),
  ]);
  return { total: total.n, rows: rows.map(({ before, after, at, ...r }) => ({ ...r, at: at.toISOString(), changes: diff(before, after) })) };
}

export async function auditOptions(ctx: Ctx) {
  const school = eq(auditLog.schoolId, ctx.schoolId);
  const [entities, actions, actors] = await Promise.all([
    db.selectDistinct({ v: auditLog.entity }).from(auditLog).where(school).orderBy(asc(auditLog.entity)),
    db.selectDistinct({ v: auditLog.action }).from(auditLog).where(school).orderBy(asc(auditLog.action)),
    db.selectDistinct({ id: auditLog.actorId, name: user.name }).from(auditLog).innerJoin(user, eq(auditLog.actorId, user.id)).where(school).orderBy(asc(user.name)),
  ]);
  return { entities: entities.map((e) => e.v), actions: actions.map((a) => a.v), actors: actors.map((a) => ({ value: a.id!, label: a.name })) };
}
