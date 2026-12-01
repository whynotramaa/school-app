import "server-only";
import { cache } from "react";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, grades, leaveTypes, levels, periods, rooms, sections, staff, streams, subjects, houses, gradingScales, terms } from "@/db/schema";

export const getLevels = cache((schoolId: string) => db.select().from(levels).where(eq(levels.schoolId, schoolId)).orderBy(asc(levels.position)));

export const getGrades = cache((schoolId: string) =>
  db
    .select({ id: grades.id, name: grades.name, position: grades.position, levelId: grades.levelId, levelKind: levels.kind, levelName: levels.name })
    .from(grades)
    .innerJoin(levels, eq(grades.levelId, levels.id))
    .where(eq(grades.schoolId, schoolId))
    .orderBy(asc(grades.position)),
);

export const getSections = cache((schoolId: string) =>
  db
    .select({
      id: sections.id,
      name: sections.name,
      gradeId: sections.gradeId,
      gradeName: grades.name,
      levelKind: levels.kind,
      classTeacherId: sections.classTeacherId,
      roomId: sections.roomId,
      label: sql<string>`${grades.name} || ' ' || ${sections.name}`,
    })
    .from(sections)
    .innerJoin(grades, eq(sections.gradeId, grades.id))
    .innerJoin(levels, eq(grades.levelId, levels.id))
    .where(eq(sections.schoolId, schoolId))
    .orderBy(asc(grades.position), asc(sections.name)),
);

export const getStaff = cache((schoolId: string) =>
  db.select().from(staff).where(and(eq(staff.schoolId, schoolId), eq(staff.status, "active"))).orderBy(asc(staff.name)),
);

export const getSubjects = cache((schoolId: string) => db.select().from(subjects).where(eq(subjects.schoolId, schoolId)).orderBy(asc(subjects.name)));
export const getStreams = cache((schoolId: string) => db.select().from(streams).where(eq(streams.schoolId, schoolId)).orderBy(asc(streams.name)));
export const getRooms = cache((schoolId: string) => db.select().from(rooms).where(eq(rooms.schoolId, schoolId)).orderBy(asc(rooms.name)));
export const getHouses = cache((schoolId: string) => db.select().from(houses).where(eq(houses.schoolId, schoolId)).orderBy(asc(houses.name)));
export const getPeriods = cache((schoolId: string) => db.select().from(periods).where(eq(periods.schoolId, schoolId)).orderBy(asc(periods.position)));
export const getLeaveTypes = cache((schoolId: string) => db.select().from(leaveTypes).where(eq(leaveTypes.schoolId, schoolId)).orderBy(asc(leaveTypes.name)));
export const getYears = cache((schoolId: string) => db.select().from(academicYears).where(eq(academicYears.schoolId, schoolId)).orderBy(asc(academicYears.bsYear)));
export const getTerms = cache((schoolId: string) => db.select().from(terms).where(eq(terms.schoolId, schoolId)).orderBy(asc(terms.position)));
export const getScale = cache(async (schoolId: string) => (await db.select().from(gradingScales).where(eq(gradingScales.schoolId, schoolId)).limit(1))[0]);

export const options = <T extends { id: string }>(rows: T[], label: (row: T) => string) => rows.map((row) => ({ value: row.id, label: label(row) }));
