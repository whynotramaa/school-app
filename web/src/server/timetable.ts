import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { grades, rooms, sections, staff, subjects, timetableSlots } from "@/db/schema";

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
