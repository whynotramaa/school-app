import "server-only";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { and, count, eq, gte, inArray, isNotNull, isNull, lte, ne, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  periods, schoolProfile,
  admissionCycles, announcements, applications, attendanceMarks, attendanceSessions, enrollments, examSubjects, exams, gatePasses,
  grades, homework, infirmaryVisits, invoices, payments, refunds, sections, staff, staffAttendance, staffLeaves, studentLeaves, students,
  subjects, substitutions, teachingAssignments, trips, visitors,
} from "@/db/schema";
import { adToBs, addDays, bsMonthEnd, bsMonthStart, todayBs, todayIso } from "@campus/core/bs";
import { STAGES, type Stage } from "@campus/core/admissions";
import { LEADERS } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { percent, visibleSections } from "@/server/attendance";
import { sum, loadDues } from "@/server/fees";
import { countUnreadThreads } from "@/server/messages";
import { getSections } from "@/server/queries";
import { loadDay } from "@/server/timetable";

const live = (ctx: Ctx) => and(eq(payments.schoolId, ctx.schoolId), isNull(payments.voidedAt));

export function lastMonths(n: number) {
  const now = todayBs();
  return Array.from({ length: n }, (_, i) => {
    const index = now.year * 12 + (now.month - 1) - (n - 1 - i);
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
  });
}

export async function collectionTrend(ctx: Ctx) {
  const months = lastMonths(12);
  const first = months[0];
  const rows = await db
    .select({ on: payments.receivedOn, total: sum(payments.amount) })
    .from(payments)
    .where(and(live(ctx), gte(payments.receivedOn, bsMonthStart(first.year, first.month))))
    .groupBy(payments.receivedOn);
  const totals = new Map<string, number>();
  for (const r of rows) {
    const bs = adToBs(r.on);
    const key = `${bs.year}-${bs.month}`;
    totals.set(key, (totals.get(key) ?? 0) + r.total);
  }
  return months.map((m) => ({ ...m, total: totals.get(`${m.year}-${m.month}`) ?? 0 }));
}

const collectedBetween = async (ctx: Ctx, from: string, to: string) =>
  (await db.select({ total: sum(payments.amount) }).from(payments).where(and(live(ctx), gte(payments.receivedOn, from), lte(payments.receivedOn, to))))[0].total;

export async function ownerHome(ctx: Ctx) {
  const today = todayIso();
  const [trend, [dues], [enrolled], openCycles] = await Promise.all([
    collectionTrend(ctx),
    db
      .select({ total: sum(sql`${invoices.total} - ${invoices.paid}`) })
      .from(invoices)
      .where(and(eq(invoices.schoolId, ctx.schoolId), ne(invoices.status, "void"), sql`${invoices.total} > ${invoices.paid}`)),
    db
      .select({ n: count() })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active"))),
    db.select({ id: admissionCycles.id }).from(admissionCycles).where(and(eq(admissionCycles.schoolId, ctx.schoolId), gte(admissionCycles.closesOn, today), lte(admissionCycles.opensOn, today))),
  ]);
  const ids = openCycles.map((c) => c.id);
  const staged = ids.length
    ? await db.select({ stage: applications.stage, n: count() }).from(applications).where(and(eq(applications.schoolId, ctx.schoolId), inArray(applications.cycleId, ids))).groupBy(applications.stage)
    : [];
  const byStage = new Map(staged.map((s) => [s.stage, s.n]));
  return {
    trend,
    thisMonth: trend[11].total,
    lastMonth: trend[10].total,
    outstanding: dues.total,
    enrolled: enrolled.n,
    cycles: ids.length,
    funnel: STAGES.map((stage: Stage) => ({ stage, n: byStage.get(stage) ?? 0 })),
  };
}

export async function absentStaffToday(ctx: Ctx) {
  const today = todayIso();
  const [marked, onLeave] = await Promise.all([
    db
      .select({ id: staff.id, name: staff.name, gender: staff.gender })
      .from(staffAttendance)
      .innerJoin(staff, eq(staffAttendance.staffId, staff.id))
      .where(and(eq(staffAttendance.schoolId, ctx.schoolId), eq(staffAttendance.on, today), inArray(staffAttendance.status, ["absent", "leave"]))),
    db
      .select({ id: staff.id, name: staff.name, gender: staff.gender })
      .from(staffLeaves)
      .innerJoin(staff, eq(staffLeaves.staffId, staff.id))
      .where(and(eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.status, "approved"), lte(staffLeaves.startsOn, today), gte(staffLeaves.endsOn, today))),
  ]);
  return [...new Map([...marked, ...onLeave].map((s) => [s.id, s])).values()];
}

export async function studentAttendanceToday(ctx: Ctx, sectionIds: string[]) {
  if (!sectionIds.length) return { submitted: new Set<string>(), present: 0, absent: 0 };
  const today = todayIso();
  const [sessions, marks] = await Promise.all([
    db.selectDistinct({ sectionId: attendanceSessions.sectionId }).from(attendanceSessions).where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.on, today), inArray(attendanceSessions.sectionId, sectionIds))),
    db
      .select({ status: attendanceMarks.status, n: count() })
      .from(attendanceMarks)
      .innerJoin(attendanceSessions, eq(attendanceMarks.sessionId, attendanceSessions.id))
      .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.on, today), inArray(attendanceSessions.sectionId, sectionIds)))
      .groupBy(attendanceMarks.status),
  ]);
  const n = (...statuses: string[]) => marks.filter((m) => statuses.includes(m.status)).reduce((a, m) => a + m.n, 0);
  return { submitted: new Set(sessions.map((s) => s.sectionId)), present: n("present", "late"), absent: n("absent") };
}

export async function leadershipHome(ctx: Ctx) {
  const today = todayIso();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const school = (t: { schoolId: AnyPgColumn }) => eq(t.schoolId, ctx.schoolId);
  const [allSections, attendance, absentStaff, [staffLeave], [studentLeave], [refund], [toLock], [infirmary], [gate], [emergency], [subs]] = await Promise.all([
    getSections(ctx.schoolId),
    getSections(ctx.schoolId).then((all) => studentAttendanceToday(ctx, all.map((s) => s.id))),
    absentStaffToday(ctx),
    db.select({ n: count() }).from(staffLeaves).where(and(school(staffLeaves), eq(staffLeaves.status, "waiting"))),
    db.select({ n: count() }).from(studentLeaves).where(and(school(studentLeaves), eq(studentLeaves.status, "waiting"))),
    db.select({ n: count() }).from(refunds).where(and(school(refunds), eq(refunds.status, "waiting"))),
    db
      .select({ n: count() })
      .from(examSubjects)
      .innerJoin(exams, eq(examSubjects.examId, exams.id))
      .where(and(school(examSubjects), eq(exams.status, "marks_open"), isNull(examSubjects.lockedAt))),
    db.select({ n: count() }).from(infirmaryVisits).where(and(school(infirmaryVisits), gte(infirmaryVisits.createdAt, weekAgo))),
    db.select({ n: count() }).from(gatePasses).where(and(school(gatePasses), gte(gatePasses.createdAt, weekAgo))),
    db.select({ n: count() }).from(announcements).where(and(school(announcements), eq(announcements.emergency, true), gte(announcements.publishedAt, weekAgo))),
    db.select({ n: count() }).from(substitutions).where(and(school(substitutions), eq(substitutions.on, today))),
  ]);
  return {
    sectionTotal: allSections.length,
    submitted: attendance.submitted.size,
    presentPercent: percent(attendance.present, attendance.absent),
    absentStaff,
    staffLeave: staffLeave.n,
    studentLeave: studentLeave.n,
    refunds: refund.n,
    toLock: toLock.n,
    infirmary: infirmary.n,
    gate: gate.n,
    emergency: emergency.n,
    subs: subs.n,
  };
}

export async function accountantHome(ctx: Ctx) {
  const today = todayIso();
  const now = todayBs();
  const from = bsMonthStart(now.year, now.month);
  const to = bsMonthEnd(now.year, now.month);
  const [todayTotal, collected, [billed], topDues] = await Promise.all([
    collectedBetween(ctx, today, today),
    collectedBetween(ctx, from, to),
    db
      .select({ total: sum(invoices.total) })
      .from(invoices)
      .where(and(eq(invoices.schoolId, ctx.schoolId), eq(invoices.bsYear, now.year), eq(invoices.bsMonth, now.month), ne(invoices.status, "void"))),
    loadDues(ctx, 5),
  ]);
  return { todayTotal, collected, billed: billed.total, topDues };
}

export async function teacherHome(ctx: Ctx) {
  const today = todayIso();
  const [mine, day, attendance, [homeworkDue], unread, sheets] = await Promise.all([
    visibleSections(ctx),
    ctx.staffId ? loadDay(ctx.schoolId, ctx.year.id, { staffId: ctx.staffId }) : null,
    visibleSections(ctx).then((all) => studentAttendanceToday(ctx, all.map((s) => s.id))),
    db
      .select({ n: count() })
      .from(homework)
      .where(and(eq(homework.schoolId, ctx.schoolId), eq(homework.staffId, ctx.staffId ?? ""), gte(homework.dueOn, today), lte(homework.dueOn, addDays(today, 6)))),
    countUnreadThreads(ctx),
    db
      .selectDistinct({ examId: exams.id, exam: exams.name, id: examSubjects.id, sectionId: sections.id, section: sql<string>`${grades.name} || ' ' || ${sections.name}`, subject: subjects.name })
      .from(teachingAssignments)
      .innerJoin(sections, eq(teachingAssignments.sectionId, sections.id))
      .innerJoin(grades, eq(sections.gradeId, grades.id))
      .innerJoin(subjects, eq(teachingAssignments.subjectId, subjects.id))
      .innerJoin(examSubjects, and(eq(examSubjects.gradeId, sections.gradeId), eq(examSubjects.subjectId, teachingAssignments.subjectId)))
      .innerJoin(exams, and(eq(examSubjects.examId, exams.id), eq(exams.status, "marks_open"), eq(exams.yearId, ctx.year.id)))
      .where(and(eq(teachingAssignments.schoolId, ctx.schoolId), eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.staffId, ctx.staffId ?? ""), isNull(examSubjects.lockedAt))),
  ]);
  return {
    day,
    sections: mine.map((s) => ({ id: s.id, label: s.label, taken: attendance.submitted.has(s.id) })),
    homeworkDue: homeworkDue.n,
    unread,
    sheets,
  };
}

export async function officeHome(ctx: Ctx) {
  const today = todayIso();
  const start = new Date(`${today}T00:00:00+05:45`);
  const [[visitorsToday], [gatePassesToday], [open]] = await Promise.all([
    db.select({ n: count() }).from(visitors).where(and(eq(visitors.schoolId, ctx.schoolId), gte(visitors.inAt, start))),
    db.select({ n: count() }).from(gatePasses).where(and(eq(gatePasses.schoolId, ctx.schoolId), gte(gatePasses.createdAt, start))),
    db.select({ n: count() }).from(applications).where(and(eq(applications.schoolId, ctx.schoolId), notInArray(applications.stage, ["admitted", "declined"]))),
  ]);
  return { visitors: visitorsToday.n, gatePasses: gatePassesToday.n, openApplications: open.n };
}

export async function transportHome(ctx: Ctx) {
  const today = todayIso();
  const [[active], [late]] = await Promise.all([
    db.select({ n: count() }).from(trips).where(and(eq(trips.schoolId, ctx.schoolId), eq(trips.on, today), isNotNull(trips.startedAt), isNull(trips.endedAt))),
    db.select({ n: count() }).from(trips).where(and(eq(trips.schoolId, ctx.schoolId), eq(trips.on, today), sql`${trips.lateMinutes} > 0`)),
  ]);
  return { active: active.n, late: late.n };
}

export function greeting() {
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kathmandu" }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export async function setupSteps(ctx: Ctx) {
  const school = eq(students.schoolId, ctx.schoolId);
  const [activeStudents, staffCount, sectionCount, subjectCount, periodCount, [profile]] = await Promise.all([
    db.$count(students, and(school, eq(students.status, "active"))),
    db.$count(staff, and(eq(staff.schoolId, ctx.schoolId), eq(staff.status, "active"))),
    db.$count(sections, eq(sections.schoolId, ctx.schoolId)),
    db.$count(subjects, eq(subjects.schoolId, ctx.schoolId)),
    db.$count(periods, eq(periods.schoolId, ctx.schoolId)),
    db.select({ logoKey: schoolProfile.logoKey, address: schoolProfile.address }).from(schoolProfile).where(eq(schoolProfile.schoolId, ctx.schoolId)),
  ]);

  return [
    { done: !!(profile?.logoKey && profile.address), title: "Add your logo and address", body: "They appear on receipts and report cards.", href: "/app/setup" },
    { done: sectionCount > 0, title: "Create sections", body: "Grades are ready. Add sections like A and B.", href: "/app/setup/structure" },
    { done: subjectCount > 0, title: "Add subjects", body: "Then choose which ones each grade takes.", href: "/app/setup/subjects" },
    { done: staffCount > 1, title: "Invite your team", body: "Teachers sign in with a code sent to their email.", href: "/app/staff" },
    { done: activeStudents > 0, title: "Bring in students", body: "Import your whole school from one Excel sheet.", href: "/app/students/import" },
    { done: periodCount > 0 && sectionCount > 0, title: "Build the timetable", body: "Fill the week section by section.", href: "/app/timetable" },
  ];
}

export async function loadHome(ctx: Ctx) {
  const base = { firstName: ctx.user.name.split(" ")[0] || "there", greeting: greeting(), school: ctx.school.name, role: ctx.role, hasYear: !!ctx.year };
  const setup = LEADERS.includes(ctx.role) ? setupSteps(ctx) : Promise.resolve([]);
  if (!ctx.year) return { ...base, steps: await setup };
  switch (ctx.role) {
    case "owner": {
      const [steps, owner, leadership] = await Promise.all([setup, ownerHome(ctx), leadershipHome(ctx)]);
      return { ...base, steps, owner, leadership };
    }
    case "principal":
    case "coordinator": {
      const [steps, leadership] = await Promise.all([setup, leadershipHome(ctx)]);
      return { ...base, steps, leadership };
    }
    case "accountant":
      return { ...base, steps: await setup, accountant: await accountantHome(ctx) };
    case "teacher":
      return { ...base, steps: await setup, teacher: await teacherHome(ctx) };
    case "office":
      return { ...base, steps: await setup, office: await officeHome(ctx) };
    case "transport":
      return { ...base, steps: await setup, transport: await transportHome(ctx) };
    default:
      return { ...base, steps: await setup };
  }
}
