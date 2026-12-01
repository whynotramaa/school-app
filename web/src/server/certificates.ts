import "server-only";
import { and, asc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, enrollments, exams, studentGuardians, guardians, students } from "@/db/schema";
import { KINDS, type CertificateKind, type MarksheetRow } from "@campus/core/certificates";
import { formatAd, formatBs } from "@campus/core/bs";
import { UserError } from "@/server/action";
import type { Ctx } from "@/server/context";
import { loadLedger } from "@/server/exams";
import { formatMark } from "@campus/core/grading";
import { getSections } from "@/server/queries";

export const verifyUrl = (token: string) => `${process.env.BETTER_AUTH_URL ?? "http://localhost:3000"}/verify/${token}`;

export async function publishedExams(ctx: Ctx) {
  return db
    .select({ id: exams.id, name: exams.name })
    .from(exams)
    .where(and(eq(exams.schoolId, ctx.schoolId), eq(exams.status, "published"), lte(exams.publishAt, new Date())))
    .orderBy(asc(exams.name));
}

export async function prefillFields(ctx: Ctx, studentId: string, kind: CertificateKind, examId: string | null) {
  const [student] = await db.select().from(students).where(and(eq(students.id, studentId), eq(students.schoolId, ctx.schoolId)));
  if (!student) throw new UserError("That student no longer exists.");
  const [links, history, sections] = await Promise.all([
    db
      .select({ relation: studentGuardians.relation, name: guardians.name, isPrimary: studentGuardians.isPrimary })
      .from(studentGuardians)
      .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
      .where(and(eq(studentGuardians.studentId, studentId), eq(studentGuardians.schoolId, ctx.schoolId))),
    db
      .select({ bsYear: academicYears.bsYear, sectionId: enrollments.sectionId, yearId: enrollments.yearId })
      .from(enrollments)
      .innerJoin(academicYears, eq(enrollments.yearId, academicYears.id))
      .where(and(eq(enrollments.studentId, studentId), eq(enrollments.schoolId, ctx.schoolId)))
      .orderBy(asc(academicYears.bsYear)),
    getSections(ctx.schoolId),
  ]);
  const relative = (word: string) => links.find((l) => l.relation.toLowerCase().includes(word))?.name ?? "";
  const latest = history.at(-1);
  const grade = sections.find((s) => s.id === latest?.sectionId)?.label ?? "";
  const first = history[0]?.bsYear;
  const last = history.at(-1)?.bsYear;

  const values: Record<string, string> = {
    studentName: student.name,
    fatherName: relative("father") || (links.find((l) => l.isPrimary)?.name ?? ""),
    motherName: relative("mother"),
    dobBs: formatBs(student.dob),
    dobAd: formatAd(student.dob),
    grade,
    admissionNo: student.admissionNo,
    yearsAttended: kind === "bonafide" ? (first ? `BS ${first}` : "") : first ? `BS ${first} to BS ${last}` : "",
    conduct: "Good",
    leftOnBs: formatBs(student.leftOn),
    leavingReason: student.leftReason ?? "",
    purpose: "",
    examName: "",
  };
  if (kind === "marksheet") {
    const exam = examId ? (await publishedExams(ctx)).find((e) => e.id === examId) : null;
    values.examName = exam?.name ?? "";
  }
  return KINDS[kind].fields.map((f) => ({ ...f, value: values[f.key] ?? "" }));
}

export async function marksheetSnapshot(ctx: Ctx, studentId: string, examId: string) {
  const [exam] = (await publishedExams(ctx)).filter((e) => e.id === examId);
  if (!exam) throw new UserError("Choose a published exam.");
  const [full] = await db.select({ yearId: exams.yearId }).from(exams).where(and(eq(exams.id, examId), eq(exams.schoolId, ctx.schoolId)));
  const [enrollment] = await db
    .select({ sectionId: enrollments.sectionId })
    .from(enrollments)
    .where(and(eq(enrollments.studentId, studentId), eq(enrollments.yearId, full.yearId), eq(enrollments.schoolId, ctx.schoolId)));
  if (!enrollment) throw new UserError("This student wasn't enrolled when that exam was held.");
  const ledger = await loadLedger(ctx, examId, enrollment.sectionId);
  const row = ledger.rows.find((r) => r.student.id === studentId);
  if (!row) throw new UserError("No results found for this student.");
  const subjects: MarksheetRow[] = ledger.subjects
    .filter((s) => row.bySubject.has(s.id))
    .map((s) => {
      const r = row.bySubject.get(s.id)!;
      return { name: s.name, theory: r.absent ? "ABS" : formatMark(r.theory), practical: r.absent ? "ABS" : formatMark(r.practical), total: formatMark(r.total), full: formatMark(r.full), letter: r.letter, gpa: r.gpa == null ? "" : r.gpa.toFixed(2) };
    });
  return {
    subjects: JSON.stringify(subjects),
    gpa: row.overall.gpa?.toFixed(2) ?? "",
    letter: row.overall.letter,
    percent: String(row.overall.percent),
    rank: row.rank ? String(row.rank) : "",
    examName: exam.name,
  };
}
