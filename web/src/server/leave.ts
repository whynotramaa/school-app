import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, grades, sections, studentLeaves, students } from "@/db/schema";
import { ACADEMIC } from "@campus/core/roles";
import { visibleSections } from "@/server/attendance";
import type { Ctx } from "@/server/context";

export async function canDecideForStudent(ctx: Ctx, studentId: string) {
  if (ACADEMIC.includes(ctx.role)) return true;
  if (!ctx.staffId || !ctx.year) return false;
  const [row] = await db
    .select({ classTeacherId: sections.classTeacherId })
    .from(enrollments)
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .where(and(eq(enrollments.studentId, studentId), eq(enrollments.yearId, ctx.year.id)));
  return row?.classTeacherId === ctx.staffId;
}

export async function listStudentLeaves(ctx: Ctx) {
  const visible = ctx.role === "office" || ACADEMIC.includes(ctx.role) ? null : (await visibleSections(ctx)).map((s) => s.id);
  if (visible && !visible.length) return [];
  const rows = await db
    .select({
      id: studentLeaves.id,
      studentId: studentLeaves.studentId,
      name: students.name,
      section: sql<string | null>`${grades.name} || ' ' || ${sections.name}`,
      classTeacherId: sections.classTeacherId,
      startsOn: studentLeaves.startsOn,
      endsOn: studentLeaves.endsOn,
      reason: studentLeaves.reason,
      attachmentKey: studentLeaves.attachmentKey,
      status: studentLeaves.status,
    })
    .from(studentLeaves)
    .innerJoin(students, eq(studentLeaves.studentId, students.id))
    .leftJoin(enrollments, and(eq(enrollments.studentId, students.id), eq(enrollments.yearId, ctx.year.id)))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(grades, eq(sections.gradeId, grades.id))
    .where(and(eq(studentLeaves.schoolId, ctx.schoolId), visible ? inArray(sections.id, visible) : undefined))
    .orderBy(desc(studentLeaves.startsOn));
  return rows.map(({ classTeacherId, ...r }) => ({ ...r, canDecide: ACADEMIC.includes(ctx.role) || (!!ctx.staffId && classTeacherId === ctx.staffId) }));
}
