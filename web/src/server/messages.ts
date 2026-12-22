import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, guardians, messages, reads, staff, studentGuardians, students, threads, user } from "@/db/schema";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { visibleSections } from "@/server/attendance";
import { getSections } from "@/server/queries";

export function threadAccess(ctx: Ctx) {
  if (ACADEMIC.includes(ctx.role)) return eq(threads.schoolId, ctx.schoolId);
  return ctx.staffId ? and(eq(threads.schoolId, ctx.schoolId), eq(threads.staffId, ctx.staffId)) : sql`false`;
}

export async function listThreads(ctx: Ctx) {
  const rows = await db
    .select({
      id: threads.id,
      topic: threads.topic,
      subject: threads.subject,
      guardianUserId: threads.guardianUserId,
      closedAt: threads.closedAt,
      student: students.name,
      guardian: user.name,
      teacher: staff.name,
    })
    .from(threads)
    .innerJoin(students, eq(threads.studentId, students.id))
    .innerJoin(user, eq(threads.guardianUserId, user.id))
    .leftJoin(staff, eq(threads.staffId, staff.id))
    .where(threadAccess(ctx))
    .orderBy(desc(threads.updatedAt))
    .limit(300);
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [last, seen] = await Promise.all([
    db
      .selectDistinctOn([messages.threadId], { threadId: messages.threadId, body: messages.body, authorId: messages.authorId, at: messages.createdAt })
      .from(messages)
      .where(and(eq(messages.schoolId, ctx.schoolId), inArray(messages.threadId, ids)))
      .orderBy(messages.threadId, desc(messages.createdAt)),
    db.select({ entityId: reads.entityId, readAt: reads.readAt }).from(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, "thread"), eq(reads.userId, ctx.userId), inArray(reads.entityId, ids))),
  ]);
  const lastBy = new Map(last.map((m) => [m.threadId, m]));
  const seenBy = new Map(seen.map((s) => [s.entityId, s.readAt]));
  return rows.map((r) => {
    const m = lastBy.get(r.id);
    const guardianSpoke = !!m && m.authorId === r.guardianUserId;
    const readAt = seenBy.get(r.id);
    return { ...r, closed: !!r.closedAt, lastBody: m?.body ?? "", lastAt: m?.at.toISOString() ?? null, unread: guardianSpoke && (!readAt || readAt < m!.at) };
  });
}

export async function countUnreadThreads(ctx: Ctx) {
  const last = db.select({ authorId: messages.authorId, at: messages.createdAt }).from(messages).where(eq(messages.threadId, threads.id)).orderBy(desc(messages.createdAt)).limit(1).as("last");
  const [row] = await db
    .select({ n: count() })
    .from(threads)
    .innerJoinLateral(last, eq(last.authorId, threads.guardianUserId))
    .leftJoin(reads, and(eq(reads.entity, "thread"), eq(reads.entityId, threads.id), eq(reads.userId, ctx.userId)))
    .where(and(threadAccess(ctx), or(isNull(reads.readAt), lt(reads.readAt, last.at))));
  return row.n;
}

export async function studentsWithGuardians(ctx: Ctx) {
  const sections = ctx.role === "office" ? await getSections(ctx.schoolId) : await visibleSections(ctx);
  if (!sections.length || !ctx.year) return { sections: [], people: [] };
  const rows = await db
    .select({
      id: students.id,
      name: students.name,
      sectionId: enrollments.sectionId,
      rollNo: enrollments.rollNo,
      guardianId: guardians.id,
      guardianName: guardians.name,
      relation: studentGuardians.relation,
      userId: guardians.userId,
      email: guardians.email,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(studentGuardians, eq(studentGuardians.studentId, students.id))
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active"), inArray(enrollments.sectionId, sections.map((s) => s.id))))
    .orderBy(asc(students.name));
  const byStudent = new Map<string, { id: string; name: string; sectionId: string; guardians: { id: string; userId: string | null; name: string; relation: string; email: string | null }[] }>();
  for (const r of rows) {
    const s = byStudent.get(r.id) ?? { id: r.id, name: r.name, sectionId: r.sectionId, guardians: [] };
    s.guardians.push({ id: r.guardianId, userId: r.userId, name: r.guardianName, relation: r.relation, email: r.email });
    byStudent.set(r.id, s);
  }
  return { sections: sections.map((s) => ({ value: s.id, label: s.label })), people: [...byStudent.values()] };
}
