import "server-only";
import { and, desc, eq, inArray, like, lte, or } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { announcements, enrollments, grades, reads, sections, stops, transportAssignments, type Audience } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { RECORDS } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { audienceLabel, resolveAudience, type Recipient, type ResolvedAudience } from "@/server/audience";
import { enqueue } from "@/server/jobs";

export const PUBLISHERS = RECORDS;
export const READ_ENTITY = "announcement";

export const nepalTime = (isoDate: string, time: string) => new Date(`${isoDate}T${time}:00+05:45`);

const paragraphs = (text: string) => escapeHtml(text).replace(/\n/g, "<br>");

export async function queueEmails(tx: Tx, args: { key: string; subject: string; title: string; body: string; recipients: Recipient[]; runAt: Date }) {
  const seen = new Set<string>();
  for (const person of args.recipients) {
    const email = person.email?.trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    await enqueue(tx, "email", { to: email, subject: args.subject, html: emailLayout(args.title, `<p>${paragraphs(args.body)}</p>`) }, { runAt: args.runAt, dedupeKey: `${args.key}:${email}` });
  }
  return seen.size;
}

export async function createNotice(ctx: Ctx, values: { title: string; body: string; audience: Audience; emergency: boolean; needsAck: boolean; publishedAt: Date }) {
  const resolved = await resolveAudience(ctx.schoolId, values.audience);
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(announcements).values({ ...values, schoolId: ctx.schoolId, authorId: ctx.userId }).returning({ id: announcements.id });
    await queueEmails(tx, {
      key: `notice:${row.id}`,
      subject: values.emergency ? `Emergency: ${values.title}` : values.title,
      title: values.title,
      body: values.body,
      recipients: resolved.recipients,
      runAt: values.publishedAt,
    });
    return { id: row.id, recipients: resolved.recipients.length };
  });
}

const resolveOnce = () => {
  const cache = new Map<string, Promise<ResolvedAudience>>();
  return (schoolId: string, audience: Audience) => {
    const key = JSON.stringify(audience);
    if (!cache.has(key)) cache.set(key, resolveAudience(schoolId, audience));
    return cache.get(key)!;
  };
};

export async function noticeReach(ctx: Ctx): Promise<(audience: Audience) => boolean> {
  if (PUBLISHERS.includes(ctx.role)) return () => true;
  if (ctx.role !== "student") return (a) => a.kind === "school" || a.kind === "staff";
  const mine = new Set<string>();
  if (ctx.studentId && ctx.year) {
    const [[placed], rides] = await Promise.all([
      db
        .select({ sectionId: sections.id, gradeId: grades.id, levelId: grades.levelId })
        .from(enrollments)
        .innerJoin(sections, eq(enrollments.sectionId, sections.id))
        .innerJoin(grades, eq(sections.gradeId, grades.id))
        .where(and(eq(enrollments.studentId, ctx.studentId), eq(enrollments.yearId, ctx.year.id))),
      db
        .selectDistinct({ routeId: stops.routeId })
        .from(transportAssignments)
        .innerJoin(stops, or(eq(stops.id, transportAssignments.pickupStopId), eq(stops.id, transportAssignments.dropStopId)))
        .where(and(eq(transportAssignments.studentId, ctx.studentId), eq(transportAssignments.yearId, ctx.year.id))),
    ]);
    if (placed) [placed.sectionId, placed.gradeId, placed.levelId].forEach((id) => mine.add(id));
    rides.forEach((r) => mine.add(r.routeId));
  }
  return (a) => a.kind === "school" || (a.kind !== "staff" && a.ids.some((id) => mine.has(id)));
}

async function noticeRows(ctx: Ctx, limit: number) {
  const publisher = PUBLISHERS.includes(ctx.role);
  const [all, reaches] = await Promise.all([
    db
      .select({ id: announcements.id, title: announcements.title, emergency: announcements.emergency, needsAck: announcements.needsAck, publishedAt: announcements.publishedAt, audience: announcements.audience })
      .from(announcements)
      .where(and(eq(announcements.schoolId, ctx.schoolId), publisher ? undefined : lte(announcements.publishedAt, new Date())))
      .orderBy(desc(announcements.publishedAt))
      .limit(publisher ? limit : 300),
    noticeReach(ctx),
  ]);
  return all.filter((r) => reaches(r.audience)).slice(0, limit);
}

export async function recentNotices(ctx: Ctx, limit: number) {
  const rows = await noticeRows(ctx, limit);
  return rows.map((n) => ({ id: n.id, title: n.title, emergency: n.emergency, publishedAt: n.publishedAt.toISOString() }));
}

export async function listNotices(ctx: Ctx) {
  const rows = await noticeRows(ctx, 100);
  const student = ctx.role === "student";
  const resolve = resolveOnce();
  const [resolved, readRows] = await Promise.all([
    Promise.all(rows.map(async (r) => (student ? { label: await audienceLabel(ctx.schoolId, r.audience), recipients: [] } : resolve(ctx.schoolId, r.audience)))),
    rows.length && !student ? db.select({ entityId: reads.entityId, userId: reads.userId }).from(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, READ_ENTITY), inArray(reads.entityId, rows.map((r) => r.id)))) : [],
  ]);
  const now = Date.now();
  const readBy = Map.groupBy(readRows, (x) => x.entityId);
  return rows.map((r, i) => {
    const openers = new Set(readBy.get(r.id)?.map((x) => x.userId));
    return {
      id: r.id,
      title: r.title,
      emergency: r.emergency,
      needsAck: r.needsAck,
      publishedAt: r.publishedAt.toISOString(),
      scheduled: r.publishedAt.getTime() > now,
      label: resolved[i].label,
      total: resolved[i].recipients.length,
      opened: resolved[i].recipients.filter((p) => p.userId && openers.has(p.userId)).length,
    };
  });
}

export type CheckIn = "safe" | "picked_up";

export async function noticeDetail(ctx: Ctx, id: string) {
  const [notice] = await db.select().from(announcements).where(and(eq(announcements.id, id), eq(announcements.schoolId, ctx.schoolId)));
  if (!notice) return null;
  const publisher = PUBLISHERS.includes(ctx.role);
  if (!publisher && (!(await noticeReach(ctx))(notice.audience) || notice.publishedAt.getTime() > Date.now())) return null;

  await db.insert(reads).values({ schoolId: ctx.schoolId, entity: READ_ENTITY, entityId: id, userId: ctx.userId }).onConflictDoNothing();

  const [resolved, readRows] = await Promise.all([
    resolveAudience(ctx.schoolId, notice.audience),
    db.select().from(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entityId, id), like(reads.entity, `${READ_ENTITY}%`))),
  ]);
  const opened = new Map(readRows.filter((r) => r.entity === READ_ENTITY).map((r) => [r.userId, r]));
  const checkRows = readRows.filter((r) => r.entity !== READ_ENTITY);
  const checkInOf = (person: Recipient): CheckIn | null => {
    const mine = checkRows.filter((r) => (person.userId && r.userId === person.userId && !r.entity.includes(":manual:")) || (person.guardianId && r.entity.endsWith(`:manual:${person.guardianId}`)));
    if (mine.some((r) => r.entity.startsWith(`${READ_ENTITY}:picked_up`))) return "picked_up";
    return mine.length ? "safe" : null;
  };
  const people = resolved.recipients.map((p) => ({
    key: p.key,
    name: p.name,
    kind: p.kind,
    guardianId: p.guardianId,
    detail: p.children.join(", "),
    hasLogin: !!p.userId,
    openedAt: p.userId ? (opened.get(p.userId)?.readAt.toISOString() ?? null) : null,
    acknowledged: p.userId ? (opened.get(p.userId)?.acknowledged ?? false) : false,
    checkIn: checkInOf(p),
  }));
  const mine = opened.get(ctx.userId);
  return {
    id: notice.id,
    title: notice.title,
    body: notice.body,
    emergency: notice.emergency,
    needsAck: notice.needsAck,
    publishedAt: notice.publishedAt.toISOString(),
    scheduled: notice.publishedAt.getTime() > Date.now(),
    label: resolved.label,
    people: ctx.role === "student" ? [] : people,
    acknowledgedByMe: mine?.acknowledged ?? false,
  };
}
