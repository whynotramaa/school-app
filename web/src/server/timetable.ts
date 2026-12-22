import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { addDays, todayIso, weekday } from "@campus/core/bs";
import { db } from "@/db";
import { calendarEntries, grades, rooms, sections, staff, subjects, timetableSlots } from "@/db/schema";
import { getPeriods } from "@/server/queries";

export function loadSlots(schoolId: string, yearId: string, filter: { sectionId?: string; staffId?: string; weekday?: number }) {
  return db
    .select({
      id: timetableSlots.id,
      weekday: timetableSlots.weekday,
      periodId: timetableSlots.periodId,
      sectionId: timetableSlots.sectionId,
      subjectId: timetableSlots.subjectId,
      staffId: timetableSlots.staffId,
      roomId: timetableSlots.roomId,
      electiveGroup: timetableSlots.electiveGroup,
      subject: subjects.name,
      teacher: staff.name,
      room: rooms.name,
      section: sections.name,
      grade: grades.name,
    })
    .from(timetableSlots)
    .innerJoin(subjects, eq(timetableSlots.subjectId, subjects.id))
    .innerJoin(sections, eq(timetableSlots.sectionId, sections.id))
    .innerJoin(grades, eq(sections.gradeId, grades.id))
    .leftJoin(staff, eq(timetableSlots.staffId, staff.id))
    .leftJoin(rooms, eq(timetableSlots.roomId, rooms.id))
    .where(
      and(
        eq(timetableSlots.schoolId, schoolId),
        eq(timetableSlots.yearId, yearId),
        filter.sectionId ? eq(timetableSlots.sectionId, filter.sectionId) : undefined,
        filter.staffId ? eq(timetableSlots.staffId, filter.staffId) : undefined,
        filter.weekday === undefined ? undefined : eq(timetableSlots.weekday, filter.weekday),
      ),
    );
}

export async function loadDay(schoolId: string, yearId: string, filter: { sectionId: string } | { staffId: string }) {
  const today = todayIso();
  const [periods, slots, holidays] = await Promise.all([
    getPeriods(schoolId),
    loadSlots(schoolId, yearId, filter),
    db
      .select({ title: calendarEntries.title, startsOn: calendarEntries.startsOn, endsOn: calendarEntries.endsOn })
      .from(calendarEntries)
      .where(and(eq(calendarEntries.schoolId, schoolId), eq(calendarEntries.kind, "holiday"), lte(calendarEntries.startsOn, addDays(today, 14)), gte(calendarEntries.endsOn, today)))
      .orderBy(asc(calendarEntries.startsOn)),
  ]);
  const holidayOn = (on: string) => holidays.find((h) => h.startsOn <= on && h.endsOn >= on);
  const classesOn = (on: string) =>
    holidayOn(on)
      ? []
      : periods.flatMap((p) =>
          slots
            .filter((s) => s.periodId === p.id && s.weekday === weekday(on))
            .map((s) => ({ id: s.id, period: p.name, starts: p.startsAt, ends: p.endsAt, subject: s.subject, teacher: s.teacher, room: s.room, section: `${s.grade} ${s.section}`, sectionId: s.sectionId })),
        );
  const next = Array.from({ length: 14 }, (_, i) => addDays(today, i + 1)).find((on) => classesOn(on).length);
  return { on: today, holiday: holidayOn(today)?.title ?? null, classes: classesOn(today), next: next ? { on: next, classes: classesOn(next) } : null };
}
