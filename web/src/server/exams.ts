import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { forbidden, notFound } from "next/navigation";
import { db } from "@/db";
import { enrollments, examSubjects, exams, gradingScales, marks, students, subjectEnrollments, subjects, teachingAssignments } from "@/db/schema";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { assignRanks, gradeSubject, overallGrade, type Scale } from "@campus/core/grading";
import { getSections } from "@/server/queries";

export async function getExam(ctx: Ctx, id: string) {
  const [exam] = await db.select().from(exams).where(and(eq(exams.id, id), eq(exams.schoolId, ctx.schoolId)));
  if (!exam) notFound();
  return exam;
}

export async function getExamScale(schoolId: string, scaleId: string): Promise<Scale & { name: string }> {
  const [scale] = await db.select().from(gradingScales).where(and(eq(gradingScales.id, scaleId), eq(gradingScales.schoolId, schoolId)));
  return { name: scale.name, bands: scale.bands, failBelow: scale.failBelow };
}

export async function canViewSection(ctx: Ctx, sectionId: string) {
  if (ACADEMIC.includes(ctx.role)) return true;
  const section = (await getSections(ctx.schoolId)).find((s) => s.id === sectionId);
  return !!section && !!ctx.staffId && section.classTeacherId === ctx.staffId;
}

export async function requireSectionView(ctx: Ctx, sectionId: string) {
  if (!(await canViewSection(ctx, sectionId))) forbidden();
}

export async function viewableSections(ctx: Ctx) {
  const all = await getSections(ctx.schoolId);
  return ACADEMIC.includes(ctx.role) ? all : all.filter((s) => ctx.staffId && s.classTeacherId === ctx.staffId);
}

export async function canEnterMarks(ctx: Ctx, sectionId: string, subjectId: string) {
  if (ACADEMIC.includes(ctx.role)) return true;
  if (!ctx.staffId) return false;
  const [row] = await db
    .select({ id: teachingAssignments.id })
    .from(teachingAssignments)
    .where(and(eq(teachingAssignments.schoolId, ctx.schoolId), eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.staffId, ctx.staffId), eq(teachingAssignments.sectionId, sectionId), eq(teachingAssignments.subjectId, subjectId)));
  return !!row;
}

export async function examSubjectRows(schoolId: string, examId: string) {
  return db
    .select({
      id: examSubjects.id,
      gradeId: examSubjects.gradeId,
      subjectId: examSubjects.subjectId,
      name: subjects.name,
      code: subjects.code,
      creditHours: subjects.creditHours,
      theoryFull: examSubjects.theoryFull,
      practicalFull: examSubjects.practicalFull,
      heldOn: examSubjects.heldOn,
      lockedAt: examSubjects.lockedAt,
    })
    .from(examSubjects)
    .innerJoin(subjects, eq(examSubjects.subjectId, subjects.id))
    .where(and(eq(examSubjects.schoolId, schoolId), eq(examSubjects.examId, examId)))
    .orderBy(asc(subjects.name));
}

export async function sectionStudents(schoolId: string, yearId: string, sectionId: string) {
  return db
    .select({ id: students.id, name: students.name, admissionNo: students.admissionNo, rollNo: enrollments.rollNo, enrollmentId: enrollments.id, photoKey: students.photoKey })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .where(and(eq(enrollments.schoolId, schoolId), eq(enrollments.yearId, yearId), eq(enrollments.sectionId, sectionId), eq(students.status, "active")))
    .orderBy(asc(enrollments.rollNo), asc(students.name));
}

export async function loadLedger(ctx: Ctx, examId: string, sectionId: string) {
  const exam = await getExam(ctx, examId);
  const section = (await getSections(ctx.schoolId)).find((s) => s.id === sectionId);
  if (!section) notFound();
  const [scale, subjectRows, roster] = await Promise.all([
    getExamScale(ctx.schoolId, exam.scaleId),
    examSubjectRows(ctx.schoolId, examId).then((rows) => rows.filter((r) => r.gradeId === section.gradeId)),
    sectionStudents(ctx.schoolId, exam.yearId, sectionId),
  ]);
  const subjectIds = subjectRows.map((s) => s.id);
  const [markRows, electives] = await Promise.all([
    subjectIds.length ? db.select().from(marks).where(and(eq(marks.schoolId, ctx.schoolId), inArray(marks.examSubjectId, subjectIds))) : [],
    roster.length
      ? db.select({ enrollmentId: subjectEnrollments.enrollmentId, subjectId: subjectEnrollments.subjectId }).from(subjectEnrollments).where(inArray(subjectEnrollments.enrollmentId, roster.map((r) => r.enrollmentId)))
      : [],
  ]);
  const markBy = new Map(markRows.map((m) => [`${m.examSubjectId}:${m.studentId}`, m]));
  const electiveSubjects = new Set(electives.map((e) => e.subjectId));
  const takes = new Set(electives.map((e) => `${e.enrollmentId}:${e.subjectId}`));

  const rows = roster.map((student) => {
    const bySubject = new Map<string, ReturnType<typeof gradeSubject>>();
    for (const s of subjectRows) {
      if (electiveSubjects.has(s.subjectId) && !takes.has(`${student.enrollmentId}:${s.subjectId}`)) continue;
      const m = markBy.get(`${s.id}:${student.id}`);
      bySubject.set(s.id, gradeSubject(scale, { theory: m?.theory ?? null, practical: m?.practical ?? null, absent: m?.absent ?? false, theoryFull: s.theoryFull, practicalFull: s.practicalFull, creditHours: s.creditHours }));
    }
    return { student, bySubject, overall: overallGrade(scale, [...bySubject.values()]) };
  });
  const ranks = assignRanks(rows);
  return { exam, scale, section, subjects: subjectRows, rows: rows.map((r) => ({ ...r, rank: ranks.get(r) ?? null })) };
}

export type Ledger = Awaited<ReturnType<typeof loadLedger>>;
