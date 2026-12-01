import "server-only";
import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { attendanceMarks, attendanceSessions, staffAttendance, staffLeaves, studentLeaves } from "@/db/schema";
import { todayIso, weekday } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import { lowAttendance, monthKey, monthOptions, parseMonth, roster, sectionMonth, studentMonth, visibleSections, type Status } from "@/server/attendance";
import { schoolDays } from "@/server/calendar";
import type { Ctx } from "@/server/context";
import { isoParam, one, type Params } from "@/server/loader";
import { getPeriods, getStaff } from "@/server/queries";
import type { View } from "./reports/reports-client";
import { loadSlots } from "@/server/timetable";

export async function loadRollCall(ctx: Ctx, q: Params) {
  const sections = await visibleSections(ctx, true);
  if (!sections.length) return null;
  const section = sections.find((s) => s.id === one(q.section)) ?? sections.find((s) => s.classTeacherId === ctx.staffId) ?? sections[0];
  const today = todayIso();
  const requested = isoParam(q.on) ?? today;
  const on = requested > today ? today : requested;
  const periodWise = section.levelKind === "plus_two";

  const periodList = periodWise ? await getPeriods(ctx.schoolId) : [];
  const seen = new Set<string>();
  const slots = periodWise
    ? (await loadSlots(ctx.schoolId, ctx.year.id, { sectionId: section.id }))
        .filter((s) => s.weekday === weekday(on) && (ctx.oversees || section.classTeacherId === ctx.staffId || s.staffId === ctx.staffId))
        .filter((s) => !seen.has(s.periodId) && seen.add(s.periodId))
        .sort((a, b) => periodList.findIndex((p) => p.id === a.periodId) - periodList.findIndex((p) => p.id === b.periodId))
    : [];
  const periodId = periodWise ? (slots.find((s) => s.periodId === one(q.period))?.periodId ?? slots[0]?.periodId ?? null) : null;

  const [people, [session], offDay] = await Promise.all([
    roster(ctx, section.id),
    periodWise && !periodId
      ? []
      : db
          .select({ id: attendanceSessions.id })
          .from(attendanceSessions)
          .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.sectionId, section.id), eq(attendanceSessions.on, on), periodId ? eq(attendanceSessions.periodId, periodId) : isNull(attendanceSessions.periodId))),
    schoolDays(ctx.schoolId, on, on).then((d) => d.length === 0),
  ]);
  const [marks, leaves] = await Promise.all([
    session ? db.select({ studentId: attendanceMarks.studentId, status: attendanceMarks.status }).from(attendanceMarks).where(eq(attendanceMarks.sessionId, session.id)) : [],
    db
      .select({ studentId: studentLeaves.studentId })
      .from(studentLeaves)
      .where(and(eq(studentLeaves.schoolId, ctx.schoolId), eq(studentLeaves.status, "approved"), lte(studentLeaves.startsOn, on), gte(studentLeaves.endsOn, on))),
  ]);
  const marked = new Map(marks.map((m) => [m.studentId, m.status]));
  const onLeave = new Set(leaves.map((l) => l.studentId));

  return {
    sectionId: section.id,
    on,
    periodId,
    sections: sections.map((s) => ({ value: s.id, label: s.label })),
    periods: slots.map((s) => ({ value: s.periodId, label: `${periodList.find((p) => p.id === s.periodId)?.name ?? ""} · ${s.subject}` })),
    periodWise,
    submitted: !!session,
    notice: offDay ? "This day is a holiday or Saturday. You can still record attendance." : null,
    rows: people.map((p) => ({ id: p.id, name: p.name, gender: p.gender, rollNo: p.rollNo, status: (marked.get(p.id) ?? (onLeave.has(p.id) ? "leave" : "present")) as Status })),
  };
}

export async function loadAttendanceReport(ctx: Ctx, q: Params) {
  const sections = await visibleSections(ctx);
  const section = sections.find((s) => s.id === one(q.section)) ?? sections.find((s) => s.classTeacherId === ctx.staffId) ?? sections[0];
  const month = parseMonth(one(q.month));
  const kind = q.view === "student" || q.view === "low" ? q.view : "section";
  const view: View = await (async () => {
    if (kind === "low") return { kind, rows: await lowAttendance(ctx, month) };
    if (!section) return { kind: "section" as const, days: [], rows: [] };
    if (kind === "student") {
      const people = await roster(ctx, section.id);
      const student = people.find((p) => p.id === one(q.student)) ?? people[0];
      return { kind, students: people.map((p) => ({ value: p.id, label: p.name })), studentId: student?.id ?? null, report: student ? await studentMonth(ctx, student.id, month) : null };
    }
    return { kind: "section" as const, ...(await sectionMonth(ctx, section.id, month)) };
  })();
  return { sectionId: section?.id ?? "", month: monthKey(month), sections: sections.map((s) => ({ value: s.id, label: s.label })), months: monthOptions(), view };
}

export async function loadStaffAttendance(ctx: Ctx, q: Params) {
  const today = todayIso();
  const requested = isoParam(q.on) ?? today;
  const on = requested > today ? today : requested;
  const [people, recorded, leaves] = await Promise.all([
    getStaff(ctx.schoolId),
    db.select().from(staffAttendance).where(and(eq(staffAttendance.schoolId, ctx.schoolId), eq(staffAttendance.on, on))),
    db
      .select({ staffId: staffLeaves.staffId })
      .from(staffLeaves)
      .where(and(eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.status, "approved"), lte(staffLeaves.startsOn, on), gte(staffLeaves.endsOn, on))),
  ]);
  const byStaff = new Map(recorded.map((r) => [r.staffId, r]));
  const onLeave = new Set(leaves.map((l) => l.staffId));
  return {
    on,
    saved: recorded.length > 0,
    rows: people.map((p) => ({
      staffId: p.id,
      name: p.name,
      gender: p.gender,
      designation: p.designation,
      status: byStaff.get(p.id)?.status ?? (onLeave.has(p.id) ? "leave" : "present"),
      checkInAt: byStaff.get(p.id)?.checkInAt?.slice(0, 5) ?? "",
    })),
  };
}
