import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { enrollments, grades, guardians, sections, studentGuardians, students } from "@/db/schema";
import type { Ctx } from "@/server/context";
import { audit } from "@/server/audit";
import { nextNumber } from "@/server/counters";
import { linkGuardian, type GuardianInput } from "@/server/people";

type NewStudent = Omit<typeof students.$inferInsert, "id" | "schoolId" | "admissionNo">;

export async function createStudentRecord(
  tx: Tx,
  ctx: Ctx,
  input: { student: NewStudent; admissionNo?: string | null; sectionId: string; streamId?: string | null; rollNo?: number | null; guardian: GuardianInput },
) {
  const number = input.admissionNo ?? String(await nextNumber(tx, ctx.schoolId, "admission"));
  const [row] = await tx.insert(students).values({ ...input.student, schoolId: ctx.schoolId, admissionNo: number }).returning({ id: students.id });
  await tx.insert(enrollments).values({ schoolId: ctx.schoolId, yearId: ctx.year.id, studentId: row.id, sectionId: input.sectionId, streamId: input.streamId, rollNo: input.rollNo });
  const link = await linkGuardian(tx, ctx.schoolId, row.id, input.guardian, true);
  await audit(tx, ctx, "student", row.id, "create", null, { ...input.student, admissionNo: number, sectionId: input.sectionId });
  return { id: row.id, admissionNo: number, siblingLinked: link.reused };
}

export async function listStudents(schoolId: string, yearId: string | undefined) {
  return db
    .select({
      id: students.id,
      name: students.name,
      admissionNo: students.admissionNo,
      gender: students.gender,
      status: students.status,
      photoKey: students.photoKey,
      sectionId: enrollments.sectionId,
      section: sql<string | null>`${grades.name} || ' ' || ${sections.name}`,
      gradePosition: grades.position,
      rollNo: enrollments.rollNo,
      guardian: guardians.name,
      phone: guardians.phone,
    })
    .from(students)
    .leftJoin(enrollments, and(eq(enrollments.studentId, students.id), yearId ? eq(enrollments.yearId, yearId) : sql`false`))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(grades, eq(sections.gradeId, grades.id))
    .leftJoin(studentGuardians, and(eq(studentGuardians.studentId, students.id), eq(studentGuardians.isPrimary, true)))
    .leftJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(eq(students.schoolId, schoolId))
    .orderBy(asc(grades.position), asc(sections.name), asc(enrollments.rollNo), asc(students.name));
}

export async function sectionRoster(schoolId: string, sectionId: string, yearId: string) {
  return db
    .select({ id: students.id, name: students.name, rollNo: enrollments.rollNo, photoKey: students.photoKey })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .where(and(eq(enrollments.schoolId, schoolId), eq(enrollments.sectionId, sectionId), eq(enrollments.yearId, yearId), eq(students.status, "active")))
    .orderBy(asc(enrollments.rollNo), asc(students.name));
}
