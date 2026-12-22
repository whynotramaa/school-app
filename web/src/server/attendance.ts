import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendanceMarks, attendanceSessions, enrollments, periods, students, subjects, teachingAssignments } from "@/db/schema";
import { LOW_ATTENDANCE, type Status } from "@campus/core/attendance";
import { BS_YEAR_RANGE, addDays, bsMonthEnd, bsMonthStart, daysBetween, formatBs, todayBs, weekday } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { holidaysBetween } from "@/server/calendar";
import { once } from "@/server/once";
import { getSections } from "@/server/queries";

export { LOW_ATTENDANCE, type Status };

const RANK: Record<Status, number> = { present: 0, leave: 1, late: 2, absent: 3 };

export const taughtBy = once((schoolId: string, yearId: string, staffId: string) =>
  db
    .select({ sectionId: teachingAssignments.sectionId, subjectId: teachingAssignments.subjectId })
    .from(teachingAssignments)
    .where(and(eq(teachingAssignments.schoolId, schoolId), eq(teachingAssignments.yearId, yearId), eq(teachingAssignments.staffId, staffId))),
);

export async function visibleSections(ctx: Ctx, own = false) {
  if (own ? ctx.oversees : ACADEMIC.includes(ctx.role)) return getSections(ctx.schoolId);
  if (!ctx.staffId || !ctx.year) return [];
  const [all, taught] = await Promise.all([getSections(ctx.schoolId), taughtBy(ctx.schoolId, ctx.year.id, ctx.staffId)]);
  const ids = new Set(taught.map((t) => t.sectionId));
  return all.filter((s) => s.classTeacherId === ctx.staffId || ids.has(s.id));
}

export async function canSeeStudent(ctx: Ctx, studentId: string) {
  if (ctx.role === "student") return ctx.studentId === studentId;
  if (ctx.role === "office" || ACADEMIC.includes(ctx.role)) return true;
  const visible = (await visibleSections(ctx)).map((s) => s.id);
  if (!visible.length || !ctx.year) return false;
  const rows = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.studentId, studentId), eq(enrollments.yearId, ctx.year.id), inArray(enrollments.sectionId, visible)));
  return rows.length > 0;
}

export function roster(ctx: Ctx, sectionId: string) {
  return db
    .select({ id: students.id, name: students.name, gender: students.gender, rollNo: enrollments.rollNo })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(enrollments.sectionId, sectionId), eq(students.status, "active")))
    .orderBy(asc(enrollments.rollNo), asc(students.name));
}

export type Month = { year: number; month: number };

export function parseMonth(value: unknown): Month {
  const match = typeof value === "string" ? /^(\d{4})-(\d{1,2})$/.exec(value) : null;
  const year = Number(match?.[1]);
  const month = Number(match?.[2]);
  if (match && year >= BS_YEAR_RANGE[0] && year <= BS_YEAR_RANGE[1] && month >= 1 && month <= 12) return { year, month };
  const now = todayBs();
  return { year: now.year, month: now.month };
}

export const monthKey = ({ year, month }: Month) => `${year}-${month}`;

export function monthRange({ year, month }: Month) {
  return { from: bsMonthStart(year, month), to: bsMonthEnd(year, month) };
}

export function monthOptions() {
  const now = todayBs();
  return Array.from({ length: 12 }, (_, i) => {
    const index = now.year * 12 + now.month - 1 - i;
    const m = { year: Math.floor(index / 12), month: (index % 12) + 1 };
    return { value: monthKey(m), label: formatBs(bsMonthStart(m.year, m.month), "month") };
  });
}

export const percent = (attended: number, absent: number) => (attended + absent ? Math.round((attended / (attended + absent)) * 100) : null);

export async function sectionMonth(ctx: Ctx, sectionId: string, month: Month) {
  const { from, to } = monthRange(month);
  const [people, marks, holidays] = await Promise.all([
    roster(ctx, sectionId),
    db
      .select({ studentId: attendanceMarks.studentId, on: attendanceSessions.on, status: attendanceMarks.status })
      .from(attendanceMarks)
      .innerJoin(attendanceSessions, eq(attendanceMarks.sessionId, attendanceSessions.id))
      .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.sectionId, sectionId), gte(attendanceSessions.on, from), lte(attendanceSessions.on, to))),
    holidaysBetween(ctx.schoolId, from, to),
  ]);
  const days = Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => {
    const iso = addDays(from, i);
    return { iso, day: i + 1, off: weekday(iso) === 6 || holidays.has(iso) };
  });
  const rows = people.map((p) => {
    const own = marks.filter((m) => m.studentId === p.id);
    const cells: Record<string, Status> = {};
    for (const m of own) if (!cells[m.on] || RANK[m.status] > RANK[cells[m.on]]) cells[m.on] = m.status;
    const count = (s: Status) => own.filter((m) => m.status === s).length;
    return { ...p, cells, present: count("present"), late: count("late"), absent: count("absent"), leave: count("leave"), pct: percent(count("present") + count("late"), count("absent")) };
  });
  return { days, rows };
}

export async function studentMonth(ctx: Ctx, studentId: string, month: Month) {
  const { from, to } = monthRange(month);
  const records = await db
    .select({ id: attendanceMarks.id, on: attendanceSessions.on, status: attendanceMarks.status, period: periods.name, subject: subjects.name })
    .from(attendanceMarks)
    .innerJoin(attendanceSessions, eq(attendanceMarks.sessionId, attendanceSessions.id))
    .leftJoin(periods, eq(attendanceSessions.periodId, periods.id))
    .leftJoin(subjects, eq(attendanceSessions.subjectId, subjects.id))
    .where(and(eq(attendanceMarks.schoolId, ctx.schoolId), eq(attendanceMarks.studentId, studentId), gte(attendanceSessions.on, from), lte(attendanceSessions.on, to)))
    .orderBy(desc(attendanceSessions.on), asc(periods.position));
  const count = (s: Status) => records.filter((r) => r.status === s).length;
  return { records, present: count("present"), late: count("late"), absent: count("absent"), leave: count("leave"), pct: percent(count("present") + count("late"), count("absent")) };
}

export async function lowAttendance(ctx: Ctx, month: Month) {
  const sections = (await visibleSections(ctx)).filter((s) => ACADEMIC.includes(ctx.role) || s.classTeacherId === ctx.staffId);
  if (!sections.length) return [];
  const { from, to } = monthRange(month);
  const totals = await db
    .select({
      studentId: attendanceMarks.studentId,
      sectionId: attendanceSessions.sectionId,
      attended: sql<number>`count(*) filter (where ${attendanceMarks.status} in ('present', 'late'))::int`,
      absent: sql<number>`count(*) filter (where ${attendanceMarks.status} = 'absent')::int`,
    })
    .from(attendanceMarks)
    .innerJoin(attendanceSessions, eq(attendanceMarks.sessionId, attendanceSessions.id))
    .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), inArray(attendanceSessions.sectionId, sections.map((s) => s.id)), gte(attendanceSessions.on, from), lte(attendanceSessions.on, to)))
    .groupBy(attendanceMarks.studentId, attendanceSessions.sectionId);
  const low = totals.map((t) => ({ ...t, pct: percent(t.attended, t.absent) })).filter((t) => t.pct !== null && t.pct < LOW_ATTENDANCE);
  if (!low.length) return [];
  const names = await db.select({ id: students.id, name: students.name }).from(students).where(inArray(students.id, low.map((t) => t.studentId)));
  return low
    .map((t) => ({ studentId: t.studentId, name: names.find((n) => n.id === t.studentId)?.name ?? "", section: sections.find((s) => s.id === t.sectionId)?.label ?? "", absent: t.absent, total: t.attended + t.absent, pct: t.pct! }))
    .sort((a, b) => a.pct - b.pct);
}
