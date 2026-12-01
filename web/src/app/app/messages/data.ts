import "server-only";
import { notFound } from "next/navigation";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { messages, ptmSlots, reads, staff, students, threads, user } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { isoParam, type Params } from "@/server/loader";
import { listThreads, studentsWithGuardians, threadAccess } from "@/server/messages";
import { dayRange, timeOf } from "@/server/ptm";
import { getStaff } from "@/server/queries";

export async function loadInbox(ctx: Ctx) {
  const [rows, { sections, people }] = await Promise.all([listThreads(ctx), studentsWithGuardians(ctx)]);
  return {
    threads: rows.map(({ guardianUserId, closedAt, ...t }) => t),
    sections,
    students: people
      .map((p) => ({ id: p.id, name: p.name, sectionId: p.sectionId, guardians: p.guardians.flatMap((g) => (g.userId ? [{ userId: g.userId, label: `${g.name} (${g.relation})` }] : [])) }))
      .filter((p) => p.guardians.length > 0),
  };
}

export async function loadThread(ctx: Ctx, id: string) {
  const [thread] = await db
    .select({ id: threads.id, topic: threads.topic, subject: threads.subject, closedAt: threads.closedAt, guardianUserId: threads.guardianUserId, student: students.name, guardian: user.name, teacher: staff.name })
    .from(threads)
    .innerJoin(students, eq(threads.studentId, students.id))
    .innerJoin(user, eq(threads.guardianUserId, user.id))
    .leftJoin(staff, eq(threads.staffId, staff.id))
    .where(and(eq(threads.id, id), threadAccess(ctx)));
  if (!thread) notFound();
  const [rows] = await Promise.all([
    db.select({ id: messages.id, authorId: messages.authorId, body: messages.body, at: messages.createdAt, author: user.name }).from(messages).innerJoin(user, eq(messages.authorId, user.id)).where(and(eq(messages.threadId, id), eq(messages.schoolId, ctx.schoolId))).orderBy(asc(messages.createdAt)),
    db.insert(reads).values({ schoolId: ctx.schoolId, entity: "thread", entityId: id, userId: ctx.userId }).onConflictDoUpdate({ target: [reads.entity, reads.entityId, reads.userId], set: { readAt: new Date() } }),
  ]);
  return {
    thread: { id: thread.id, topic: thread.topic, subject: thread.subject, closed: !!thread.closedAt, student: thread.student, guardian: thread.guardian, teacher: thread.teacher },
    messages: rows.map((m) => ({ id: m.id, mine: m.authorId !== thread.guardianUserId, author: m.author, body: m.body, at: m.at.toISOString() })),
  };
}

export async function loadPtm(ctx: Ctx, q: Params) {
  const on = isoParam(q.on) ?? todayIso();
  const { from, to } = dayRange(on);
  const academic = ACADEMIC.includes(ctx.role);
  const office = ctx.role === "office";
  const [slots, everyone, { sections, people }] = await Promise.all([
    db
      .select({ id: ptmSlots.id, staffId: ptmSlots.staffId, startsAt: ptmSlots.startsAt, minutes: ptmSlots.minutes, studentId: ptmSlots.studentId, student: students.name, teacher: staff.name })
      .from(ptmSlots)
      .innerJoin(staff, eq(ptmSlots.staffId, staff.id))
      .leftJoin(students, eq(ptmSlots.studentId, students.id))
      .where(and(eq(ptmSlots.schoolId, ctx.schoolId), gte(ptmSlots.startsAt, from), lt(ptmSlots.startsAt, to), academic || office ? undefined : eq(ptmSlots.staffId, ctx.staffId ?? "")))
      .orderBy(asc(ptmSlots.startsAt)),
    academic ? getStaff(ctx.schoolId) : [],
    studentsWithGuardians(ctx),
  ]);
  const staffOptions = academic ? everyone.map((s) => ({ value: s.id, label: s.name })) : ctx.staffId && !office ? [{ value: ctx.staffId, label: "You" }] : [];
  const byTeacher = new Map<string, { staffId: string; teacher: string; slots: { id: string; time: string; minutes: number; student: string | null }[] }>();
  for (const s of slots) {
    const group = byTeacher.get(s.staffId) ?? { staffId: s.staffId, teacher: s.teacher, slots: [] };
    group.slots.push({ id: s.id, time: timeOf(s.startsAt), minutes: s.minutes, student: s.student });
    byTeacher.set(s.staffId, group);
  }
  return { on, canManage: !office, groups: [...byTeacher.values()], staffOptions, sections, students: people.map((p) => ({ id: p.id, name: p.name, sectionId: p.sectionId })) };
}
