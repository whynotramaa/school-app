import "server-only";
import { and, asc, count, desc, eq, gte, inArray, lte, notInArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog, member, staff, students, user } from "@/db/schema";
import { AUDIT_ENTITIES, entitiesIn } from "@campus/core/audit";
import { ROLES, parseRoles } from "@campus/core/roles";
import type { Ctx } from "@/server/context";

export const AUDIT_PAGE = 50;

export const AUDIT_SORTS = ["at", "actor", "entity", "action"] as const;
export type AuditSort = (typeof AUDIT_SORTS)[number];

export type AuditFilters = { category: string; entity: string; actor: string; action: string; from: string; to: string; q: string; sort: AuditSort; dir: "asc" | "desc" };

const nepal = (iso: string, end: boolean) => new Date(`${iso}T${end ? "23:59:59.999" : "00:00:00"}+05:45`);

function where(ctx: Ctx, f: AuditFilters) {
  const like = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
  return and(
    eq(auditLog.schoolId, ctx.schoolId),
    f.category === "other" ? notInArray(auditLog.entity, Object.keys(AUDIT_ENTITIES)) : f.category ? inArray(auditLog.entity, entitiesIn(f.category)) : undefined,
    f.entity ? eq(auditLog.entity, f.entity) : undefined,
    f.actor ? eq(auditLog.actorId, f.actor) : undefined,
    f.action ? eq(auditLog.action, f.action) : undefined,
    f.from ? gte(auditLog.at, nepal(f.from, false)) : undefined,
    f.to ? lte(auditLog.at, nepal(f.to, true)) : undefined,
    f.q ? or(sql`${auditLog.entityId} ilike ${like}`, sql`${user.name} ilike ${like}`, sql`${auditLog.after}::text ilike ${like}`, sql`${auditLog.before}::text ilike ${like}`) : undefined,
  );
}

export type Change = { key: string; from: string; to: string };

const show = (value: unknown) => (value === undefined || value === null ? "" : typeof value === "string" ? value : JSON.stringify(value));

export function diff(before: unknown, after: unknown): Change[] {
  const a = (before && typeof before === "object" && !Array.isArray(before) ? before : {}) as Record<string, unknown>;
  const b = (after && typeof after === "object" && !Array.isArray(after) ? after : after == null ? {} : { value: after }) as Record<string, unknown>;
  if (Array.isArray(before) || Array.isArray(after)) return [{ key: "rows", from: show(before), to: show(after) }];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((key) => key !== "via" && JSON.stringify(a[key]) !== JSON.stringify(b[key]))
    .map((key) => ({ key, from: show(a[key]), to: show(b[key]) }));
}

const NAME_KEYS = ["name", "title", "receiptNo", "plate", "label", "code", "subject", "reason"];

function payloadLabel(...sources: unknown[]) {
  for (const s of sources) {
    if (!s || typeof s !== "object" || Array.isArray(s)) continue;
    const o = s as Record<string, unknown>;
    for (const k of NAME_KEYS) if (typeof o[k] === "string" && o[k]) return String(o[k]);
  }
  return null;
}

const idOf = (o: unknown, key: string) => (o && typeof o === "object" && !Array.isArray(o) && typeof (o as Record<string, unknown>)[key] === "string" ? ((o as Record<string, unknown>)[key] as string) : null);

const ORDER = { at: auditLog.at, actor: user.name, entity: auditLog.entity, action: auditLog.action };

export async function searchAudit(ctx: Ctx, filters: AuditFilters, page: number, limit = AUDIT_PAGE) {
  const filter = where(ctx, filters);
  const by = filters.dir === "asc" ? asc : desc;
  const [rows, [total]] = await Promise.all([
    db
      .select({ id: auditLog.id, at: auditLog.at, actorId: auditLog.actorId, actor: user.name, actorRole: member.role, entity: auditLog.entity, entityId: auditLog.entityId, action: auditLog.action, before: auditLog.before, after: auditLog.after })
      .from(auditLog)
      .leftJoin(user, eq(auditLog.actorId, user.id))
      .leftJoin(member, and(eq(member.userId, auditLog.actorId), eq(member.organizationId, auditLog.schoolId)))
      .where(filter)
      .orderBy(by(ORDER[filters.sort]), desc(auditLog.at), desc(auditLog.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ n: count() }).from(auditLog).leftJoin(user, eq(auditLog.actorId, user.id)).where(filter),
  ]);

  const studentIds = new Set<string>();
  const staffIds = new Set<string>();
  const userIds = new Set<string>();
  const uuid = /^[0-9a-f-]{36}$/i;
  for (const r of rows) {
    if ((r.entity === "student" || r.entity === "enrollment") && uuid.test(r.entityId)) studentIds.add(r.entityId);
    if (r.entity === "staff" && uuid.test(r.entityId)) staffIds.add(r.entityId);
    if (r.entity === "member") userIds.add(r.entityId);
    for (const src of [r.after, r.before]) {
      const s = idOf(src, "studentId");
      const t = idOf(src, "staffId");
      if (s && uuid.test(s)) studentIds.add(s);
      if (t && uuid.test(t)) staffIds.add(t);
    }
  }
  const [pupils, people, users] = await Promise.all([
    studentIds.size ? db.select({ id: students.id, name: students.name, no: students.admissionNo }).from(students).where(and(eq(students.schoolId, ctx.schoolId), inArray(students.id, [...studentIds]))) : [],
    staffIds.size ? db.select({ id: staff.id, name: staff.name }).from(staff).where(and(eq(staff.schoolId, ctx.schoolId), inArray(staff.id, [...staffIds]))) : [],
    userIds.size ? db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, [...userIds])) : [],
  ]);
  const pupil = new Map(pupils.map((p) => [p.id, `${p.name} · ${p.no}`]));
  const person = new Map(people.map((p) => [p.id, p.name]));
  const account = new Map(users.map((u) => [u.id, u.name]));

  const target = (r: (typeof rows)[number]) => {
    if (r.entity === "student" || r.entity === "enrollment") return pupil.get(r.entityId) ?? null;
    if (r.entity === "staff") return person.get(r.entityId) ?? null;
    if (r.entity === "member") return account.get(r.entityId) ?? null;
    const s = idOf(r.after, "studentId") ?? idOf(r.before, "studentId");
    if (s && pupil.has(s)) return pupil.get(s)!;
    const t = idOf(r.after, "staffId") ?? idOf(r.before, "staffId");
    if (t && person.has(t)) return person.get(t)!;
    return payloadLabel(r.after, r.before);
  };

  return {
    total: total.n,
    rows: rows.map(({ before, after, at, actorRole, actorId, ...r }) => ({
      ...r,
      at: at.toISOString(),
      actorRole: actorId ? parseRoles(actorRole).map((x) => ROLES[x]).join(", ") || null : null,
      target: target({ before, after, at, actorRole, actorId, ...r }),
      via: idOf(after, "via"),
      created: before === null,
      changes: diff(before, after),
    })),
  };
}

export async function auditOptions(ctx: Ctx) {
  const school = eq(auditLog.schoolId, ctx.schoolId);
  const [entities, actions, actors, categories] = await Promise.all([
    db.selectDistinct({ v: auditLog.entity }).from(auditLog).where(school).orderBy(asc(auditLog.entity)),
    db.selectDistinct({ v: auditLog.action }).from(auditLog).where(school).orderBy(asc(auditLog.action)),
    db.selectDistinct({ id: auditLog.actorId, name: user.name }).from(auditLog).innerJoin(user, eq(auditLog.actorId, user.id)).where(school).orderBy(asc(user.name)),
    db.select({ entity: auditLog.entity, n: count() }).from(auditLog).where(school).groupBy(auditLog.entity),
  ]);
  return { entities: entities.map((e) => e.v), actions: actions.map((a) => a.v), actors: actors.map((a) => ({ value: a.id!, label: a.name })), counts: categories };
}
