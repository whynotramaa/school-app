"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { attendanceMarks, attendanceSessions, guardians, periods, staff, staffAttendance, studentGuardians, students, timetableSlots } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { formatBs, todayIso, weekday } from "@campus/core/bs";
import { ACADEMIC, CLASSWORK, LEADERS, TEACHING } from "@campus/core/roles";
import { isoDate, optionalUuid, time, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import type { Ctx } from "@/server/context";
import { lowAttendance, parseMonth, roster, sectionMonth, studentMonth, visibleSections, canSeeStudent, type Status } from "@/server/attendance";
import { toXlsx } from "@/server/excel";
import { enqueue } from "@/server/jobs";
import { ownedIds } from "@/server/scoped";

const status = z.enum(["present", "absent", "late", "leave"]);
const STATUS_LABEL: Record<Status, string> = { present: "Present", absent: "Absent", late: "Late", leave: "On leave" };

const submission = z.object({
  sectionId: uuid,
  on: isoDate,
  periodId: optionalUuid,
  marks: z.array(z.object({ studentId: uuid, status })).min(1, "There are no students to mark."),
});

async function notifyAbsences(tx: Tx, ctx: Ctx, sessionId: string, studentIds: string[], on: string, where: string) {
  if (!studentIds.length) return;
  const rows = await tx
    .select({ studentId: studentGuardians.studentId, guardianId: guardians.id, email: guardians.email, student: students.name })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .innerJoin(students, eq(studentGuardians.studentId, students.id))
    .where(and(inArray(studentGuardians.studentId, studentIds), isNotNull(guardians.email)))
    .orderBy(desc(studentGuardians.isPrimary));
  for (const r of rows) {
    await enqueue(
      tx,
      "email",
      {
        to: r.email!,
        subject: `${r.student} was absent on ${formatBs(on)}`,
        html: emailLayout(`${r.student} was marked absent`, `<p>${escapeHtml(r.student)} was marked absent from ${escapeHtml(where)} on ${escapeHtml(formatBs(on))}. If you already told the school, you can ignore this message.</p><p>${escapeHtml(ctx.school.name)}</p>`),
      },
      { dedupeKey: `absence:${sessionId}:${r.studentId}:${r.guardianId}` },
    );
  }
}

export const submitAttendance = action(CLASSWORK, submission, async ({ sectionId, on, periodId, marks }, ctx) => {
  const section = (await visibleSections(ctx, true)).find((s) => s.id === sectionId);
  if (!section) throw new UserError("You can only take attendance for your own sections.");
  if (on > todayIso()) throw new UserError("Attendance can't be taken for a day that hasn't happened.");
  const periodWise = section.levelKind === "plus_two";
  if (periodWise && !periodId) throw new UserError("Pick a period for this section.");
  if (!periodWise && periodId) throw new UserError("This section takes attendance for the whole day.");

  const enrolled = new Set((await roster(ctx, sectionId)).map((s) => s.id));
  if (marks.length !== new Set(marks.map((m) => m.studentId)).size || marks.some((m) => !enrolled.has(m.studentId))) throw new UserError("The class list changed. Reload the page and try again.");

  let where = section.label;
  let subjectId: string | null = null;
  if (periodId) {
    await ownedIds(periods, ctx, [periodId]);
    const [slot] = await db
      .select({ subjectId: timetableSlots.subjectId, staffId: timetableSlots.staffId })
      .from(timetableSlots)
      .where(and(eq(timetableSlots.sectionId, sectionId), eq(timetableSlots.periodId, periodId), eq(timetableSlots.weekday, weekday(on)), eq(timetableSlots.yearId, ctx.year.id)));
    if (!ACADEMIC.includes(ctx.role) && section.classTeacherId !== ctx.staffId && slot?.staffId !== ctx.staffId) throw new UserError("You can only take attendance for your own periods.");
    subjectId = slot?.subjectId ?? null;
    const [period] = await db.select({ name: periods.name }).from(periods).where(eq(periods.id, periodId));
    where = `${section.label}, ${period.name}`;
  }

  const absent = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(attendanceSessions)
      .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.sectionId, sectionId), eq(attendanceSessions.on, on), periodId ? eq(attendanceSessions.periodId, periodId) : isNull(attendanceSessions.periodId)));

    if (!existing) {
      const [session] = await tx.insert(attendanceSessions).values({ schoolId: ctx.schoolId, sectionId, on, periodId, subjectId, takenBy: ctx.userId }).returning({ id: attendanceSessions.id });
      await tx.insert(attendanceMarks).values(marks.map((m) => ({ schoolId: ctx.schoolId, sessionId: session.id, ...m })));
      const counts = Object.fromEntries((Object.keys(STATUS_LABEL) as Status[]).map((s) => [s, marks.filter((m) => m.status === s).length]));
      await audit(tx, ctx, "attendance_session", session.id, "submit", null, { on, periodId, counts });
      const ids = marks.filter((m) => m.status === "absent").map((m) => m.studentId);
      await notifyAbsences(tx, ctx, session.id, ids, on, where);
      return ids.length;
    }

    const before = new Map((await tx.select().from(attendanceMarks).where(eq(attendanceMarks.sessionId, existing.id))).map((m) => [m.studentId, m]));
    const changed = marks.filter((m) => before.get(m.studentId)?.status !== m.status);
    for (const m of changed) {
      const prev = before.get(m.studentId);
      if (prev) await tx.update(attendanceMarks).set({ status: m.status }).where(eq(attendanceMarks.id, prev.id));
      else await tx.insert(attendanceMarks).values({ schoolId: ctx.schoolId, sessionId: existing.id, ...m });
    }
    if (changed.length) {
      await tx.update(attendanceSessions).set({ updatedAt: new Date() }).where(eq(attendanceSessions.id, existing.id));
      await audit(tx, ctx, "attendance_session", existing.id, "edit", changed.map((m) => ({ studentId: m.studentId, status: before.get(m.studentId)?.status ?? null })), changed);
    }
    const ids = changed.filter((m) => m.status === "absent").map((m) => m.studentId);
    await notifyAbsences(tx, ctx, existing.id, ids, on, where);
    return ids.length;
  });

  revalidatePath("/app/attendance");
  return { absent };
});

const reportInput = z.object({ sectionId: uuid, month: z.string() });

async function requireSection(ctx: Ctx, sectionId: string) {
  const section = (await visibleSections(ctx)).find((s) => s.id === sectionId);
  if (!section) throw new UserError("You can only see reports for your own sections.");
  return section;
}

export const exportSectionMonth = action(TEACHING, reportInput, async ({ sectionId, month }, ctx) => {
  const section = await requireSection(ctx, sectionId);
  const { days, rows } = await sectionMonth(ctx, sectionId, parseMonth(month));
  const letter = { present: "P", absent: "A", late: "L", leave: "E" } as const;
  return toXlsx(
    section.label,
    [
      { header: "Roll", value: (r: (typeof rows)[number]) => r.rollNo, width: 8 },
      { header: "Student", value: (r) => r.name, width: 28 },
      ...days.map((d) => ({ header: String(d.day), width: 5, value: (r: (typeof rows)[number]) => (r.cells[d.iso] ? letter[r.cells[d.iso]] : d.off ? "-" : "") })),
      { header: "Present", value: (r) => r.present },
      { header: "Late", value: (r) => r.late },
      { header: "Absent", value: (r) => r.absent },
      { header: "Leave", value: (r) => r.leave },
      { header: "Attendance %", value: (r) => r.pct },
    ],
    rows,
  );
});

export const exportStudentMonth = action(TEACHING, z.object({ studentId: uuid, month: z.string() }), async ({ studentId, month }, ctx) => {
  if (!(await canSeeStudent(ctx, studentId))) throw new UserError("You can only see reports for your own students.");
  const { records } = await studentMonth(ctx, studentId, parseMonth(month));
  return toXlsx(
    "Attendance",
    [
      { header: "Date", value: (r: (typeof records)[number]) => formatBs(r.on), width: 20 },
      { header: "Period", value: (r) => r.period },
      { header: "Subject", value: (r) => r.subject },
      { header: "Status", value: (r) => STATUS_LABEL[r.status] },
    ],
    records,
  );
});

export const exportLowAttendance = action(TEACHING, z.object({ month: z.string() }), async ({ month }, ctx) => {
  const rows = await lowAttendance(ctx, parseMonth(month));
  return toXlsx(
    "Low attendance",
    [
      { header: "Student", value: (r: (typeof rows)[number]) => r.name, width: 28 },
      { header: "Section", value: (r) => r.section },
      { header: "Absent", value: (r) => r.absent },
      { header: "Marked", value: (r) => r.total },
      { header: "Attendance %", value: (r) => r.pct },
    ],
    rows,
  );
});

const STAFF_ROLES = [...LEADERS, "office" as const];

const staffDay = z.object({
  on: isoDate,
  rows: z.array(z.object({ staffId: uuid, status, checkInAt: z.union([time, z.literal("")]).transform((v) => v || null) })),
});

export const saveStaffAttendance = action(STAFF_ROLES, staffDay, async ({ on, rows }, ctx) => {
  if (on > todayIso()) throw new UserError("Attendance can't be recorded for a day that hasn't happened.");
  await ownedIds(staff, ctx, rows.map((r) => r.staffId));
  await db.transaction(async (tx) => {
    const before = new Map((await tx.select().from(staffAttendance).where(and(eq(staffAttendance.schoolId, ctx.schoolId), eq(staffAttendance.on, on)))).map((r) => [r.staffId, r]));
    await tx
      .insert(staffAttendance)
      .values(rows.map((r) => ({ schoolId: ctx.schoolId, on, ...r })))
      .onConflictDoUpdate({ target: [staffAttendance.staffId, staffAttendance.on], set: { status: sql`excluded.status`, checkInAt: sql`excluded.check_in_at` } });
    const changed = rows.filter((r) => before.get(r.staffId)?.status !== r.status || before.get(r.staffId)?.checkInAt?.slice(0, 5) !== r.checkInAt?.slice(0, 5));
    if (changed.length) await audit(tx, ctx, "staff_attendance", on, before.size ? "edit" : "submit", changed.map((r) => ({ staffId: r.staffId, status: before.get(r.staffId)?.status ?? null })), changed);
  });
  revalidatePath("/app/attendance/staff");
  return null;
});

export const exportStaffAttendance = action(STAFF_ROLES, z.object({ on: isoDate }), async ({ on }, ctx) => {
  const rows = await db
    .select({ name: staff.name, designation: staff.designation, status: staffAttendance.status, checkInAt: staffAttendance.checkInAt })
    .from(staffAttendance)
    .innerJoin(staff, eq(staffAttendance.staffId, staff.id))
    .where(and(eq(staffAttendance.schoolId, ctx.schoolId), eq(staffAttendance.on, on)))
    .orderBy(staff.name);
  return toXlsx(
    "Staff attendance",
    [
      { header: "Name", value: (r: (typeof rows)[number]) => r.name, width: 28 },
      { header: "Designation", value: (r) => r.designation },
      { header: "Status", value: (r) => STATUS_LABEL[r.status] },
      { header: "Check in", value: (r) => r.checkInAt?.slice(0, 5) },
    ],
    rows,
  );
});
