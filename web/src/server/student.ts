import "server-only";
import { forbidden } from "next/navigation";
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { calendarEntries, diaryNotes, enrollments, homework, routes, staff, stops, studentLeaves, students, subjects, transportAssignments, trips, tripPoints } from "@/db/schema";
import { addDays, todayBs, todayIso, weekday } from "@campus/core/bs";
import { monthKey, monthOptions, parseMonth, studentMonth } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { one, type Params } from "@/server/loader";
import { listNotices } from "@/server/notices";
import { getPeriods, getSections } from "@/server/queries";
import { loadSlots } from "@/server/timetable";
import { studentFees, studentResults } from "@/server/student-records";

async function me(ctx: Ctx) {
  if (ctx.role !== "student" || !ctx.studentId) forbidden();
  const [[student], [placed]] = await Promise.all([
    db.select().from(students).where(eq(students.id, ctx.studentId)),
    db.select({ sectionId: enrollments.sectionId, rollNo: enrollments.rollNo }).from(enrollments).where(and(eq(enrollments.studentId, ctx.studentId), eq(enrollments.yearId, ctx.year.id))),
  ]);
  const section = placed ? (await getSections(ctx.schoolId)).find((s) => s.id === placed.sectionId) : undefined;
  return { id: student.id, name: student.name, gender: student.gender, admissionNo: student.admissionNo, photoKey: student.photoKey, rollNo: placed?.rollNo ?? null, section: section ?? null };
}

async function todaySlots(ctx: Ctx, sectionId: string | undefined, on: string) {
  if (!sectionId) return [];
  const [periods, slots] = await Promise.all([getPeriods(ctx.schoolId), loadSlots(ctx.schoolId, ctx.year.id, { sectionId })]);
  const day = weekday(on);
  return periods.flatMap((p) => slots.filter((s) => s.periodId === p.id && s.weekday === day).map((s) => ({ id: s.id, period: p.name, starts: p.startsAt, ends: p.endsAt, subject: s.subject, teacher: s.teacher, room: s.room })));
}

const homeworkFor = (ctx: Ctx, sectionId: string, from?: string, to?: string) =>
  db
    .select({ id: homework.id, title: homework.title, body: homework.body, dueOn: homework.dueOn, attachments: homework.attachments, subject: subjects.name, teacher: staff.name })
    .from(homework)
    .innerJoin(subjects, eq(homework.subjectId, subjects.id))
    .leftJoin(staff, eq(homework.staffId, staff.id))
    .where(and(eq(homework.schoolId, ctx.schoolId), eq(homework.sectionId, sectionId), from ? gte(homework.dueOn, from) : undefined, to ? lte(homework.dueOn, to) : undefined))
    .orderBy(desc(homework.dueOn), desc(homework.createdAt))
    .limit(120);

export async function loadMyHome(ctx: Ctx) {
  const self = await me(ctx);
  const today = todayIso();
  const [slots, due, month, fees, notices, events, photoUrl] = await Promise.all([
    todaySlots(ctx, self.section?.id, today),
    self.section ? homeworkFor(ctx, self.section.id, today, addDays(today, 7)) : [],
    studentMonth(ctx, self.id, todayBs()),
    studentFees(ctx, self.id, 1),
    listNotices(ctx),
    db.select().from(calendarEntries).where(and(eq(calendarEntries.schoolId, ctx.schoolId), gte(calendarEntries.endsOn, today))).orderBy(asc(calendarEntries.startsOn)).limit(4),
    fileUrl(self.photoKey),
  ]);
  return {
    student: { name: self.name, gender: self.gender, firstName: self.name.split(" ")[0], admissionNo: self.admissionNo, rollNo: self.rollNo, section: self.section?.label ?? null, photoUrl },
    today: slots,
    due: due.reverse().map((h) => ({ id: h.id, title: h.title, dueOn: h.dueOn, subject: h.subject })),
    attendance: { pct: month.pct, absent: month.absent, late: month.late },
    owing: fees.owing,
    nextDue: fees.nextDue,
    notices: notices.slice(0, 3).map((n) => ({ id: n.id, title: n.title, emergency: n.emergency, publishedAt: n.publishedAt })),
    events: events.map((e) => ({ id: e.id, kind: e.kind, title: e.title, startsOn: e.startsOn, endsOn: e.endsOn })),
  };
}

export async function loadMyTimetable(ctx: Ctx) {
  const self = await me(ctx);
  if (!self.section) return { section: null, periods: [], slots: [] };
  const [periods, slots] = await Promise.all([getPeriods(ctx.schoolId), loadSlots(ctx.schoolId, ctx.year.id, { sectionId: self.section.id })]);
  return { section: self.section.label, periods, slots, today: weekday(todayIso()) };
}

export async function loadMyHomework(ctx: Ctx) {
  const self = await me(ctx);
  if (!self.section) return { rows: [] };
  const rows = await homeworkFor(ctx, self.section.id);
  return {
    rows: await Promise.all(rows.map(async (r) => ({ ...r, attachments: await Promise.all(r.attachments.map(async (a) => ({ name: a.name, url: await fileUrl(a.key) }))) }))),
  };
}

export async function loadMyDiary(ctx: Ctx) {
  const self = await me(ctx);
  if (!self.section) return { rows: [] };
  const rows = await db
    .select({ id: diaryNotes.id, on: diaryNotes.on, body: diaryNotes.body, teacher: staff.name })
    .from(diaryNotes)
    .leftJoin(staff, eq(diaryNotes.staffId, staff.id))
    .where(and(eq(diaryNotes.schoolId, ctx.schoolId), eq(diaryNotes.sectionId, self.section.id)))
    .orderBy(desc(diaryNotes.on), desc(diaryNotes.createdAt))
    .limit(120);
  return { rows };
}

export async function loadMyAttendance(ctx: Ctx, q: Params) {
  const self = await me(ctx);
  const month = parseMonth(one(q.month));
  return { month: monthKey(month), months: monthOptions(), report: await studentMonth(ctx, self.id, month) };
}

export async function loadMyResults(ctx: Ctx) {
  const self = await me(ctx);
  return { results: (await studentResults(ctx, self.id)) ?? [] };
}

export async function loadMyFees(ctx: Ctx) {
  const self = await me(ctx);
  return studentFees(ctx, self.id, 60);
}

export async function loadMyLeave(ctx: Ctx) {
  const self = await me(ctx);
  const rows = await db
    .select({ id: studentLeaves.id, startsOn: studentLeaves.startsOn, endsOn: studentLeaves.endsOn, reason: studentLeaves.reason, status: studentLeaves.status })
    .from(studentLeaves)
    .where(and(eq(studentLeaves.schoolId, ctx.schoolId), eq(studentLeaves.studentId, self.id)))
    .orderBy(desc(studentLeaves.startsOn));
  return { studentId: self.id, rows };
}

export async function loadMyBus(ctx: Ctx) {
  const self = await me(ctx);
  const [assigned] = await db.select().from(transportAssignments).where(and(eq(transportAssignments.studentId, self.id), eq(transportAssignments.yearId, ctx.year.id)));
  const stopIds = [assigned?.pickupStopId, assigned?.dropStopId].filter((x): x is string => !!x);
  if (!stopIds.length) return null;
  const mine = await db.select().from(stops).where(inArray(stops.id, stopIds));
  const routeIds = [...new Set(mine.map((s) => s.routeId))];
  const [routeRows, allStops, todays] = await Promise.all([
    db.select({ id: routes.id, name: routes.name }).from(routes).where(inArray(routes.id, routeIds)),
    db.select().from(stops).where(inArray(stops.routeId, routeIds)).orderBy(asc(stops.position)),
    db.select().from(trips).where(and(eq(trips.schoolId, ctx.schoolId), eq(trips.on, todayIso()), inArray(trips.routeId, routeIds))),
  ]);
  const live = todays.filter((t) => t.startedAt && !t.endedAt);
  const points = live.length
    ? await db
        .selectDistinctOn([tripPoints.tripId], { tripId: tripPoints.tripId, lat: tripPoints.lat, lng: tripPoints.lng, at: tripPoints.at })
        .from(tripPoints)
        .where(inArray(tripPoints.tripId, live.map((t) => t.id)))
        .orderBy(tripPoints.tripId, desc(tripPoints.at))
    : [];
  const leg = (kind: "pickup" | "drop") => {
    const stop = mine.find((s) => s.id === (kind === "pickup" ? assigned.pickupStopId : assigned.dropStopId));
    if (!stop) return null;
    const trip = todays.find((t) => t.routeId === stop.routeId && t.kind === kind);
    const point = trip && points.find((p) => p.tripId === trip.id);
    return {
      kind,
      route: routeRows.find((r) => r.id === stop.routeId)?.name ?? "",
      stop: { id: stop.id, name: stop.name, lat: stop.lat, lng: stop.lng, at: (kind === "pickup" ? stop.pickupAt : stop.dropAt)?.slice(0, 5) ?? null },
      status: !trip?.startedAt ? ("not-started" as const) : trip.endedAt ? ("arrived" as const) : ("on-route" as const),
      lateMinutes: trip?.lateMinutes ?? 0,
      bus: point ? { lat: point.lat, lng: point.lng, at: point.at.toISOString() } : null,
      stops: allStops.filter((s) => s.routeId === stop.routeId).map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng })),
    };
  };
  return { legs: [leg("pickup"), leg("drop")].filter((l) => l !== null) };
}
