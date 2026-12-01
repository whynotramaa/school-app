import "server-only";
import { forbidden, notFound } from "next/navigation";
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lte, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { attendanceMarks, attendanceSessions, casRecords, enrollments, examSubjects, exams, gradeSubjects, gradingScales, marks, schoolProfile, students, subjectEnrollments, subjects, teachingAssignments, terms } from "@/db/schema";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { canEnterMarks, examSubjectRows, getExam, loadLedger, sectionStudents, viewableSections } from "@/server/exams";
import { fileUrl } from "@/server/files";
import { one, type Params } from "@/server/loader";
import { getGrades, getSections, getTerms } from "@/server/queries";
import type { CardData } from "./[id]/report-cards/report-card";

const scaleOptions = (ctx: Ctx) => db.select({ value: gradingScales.id, label: gradingScales.name }).from(gradingScales).where(eq(gradingScales.schoolId, ctx.schoolId));
const termOptions = async (ctx: Ctx) => (await getTerms(ctx.schoolId)).filter((t) => t.yearId === ctx.year.id).map((t) => ({ value: t.id, label: t.name }));

export async function loadExams(ctx: Ctx) {
  const canEdit = ACADEMIC.includes(ctx.role);
  const [rows, scales, termList] = await Promise.all([
    db
      .select({ id: exams.id, name: exams.name, status: exams.status, startsOn: exams.startsOn, endsOn: exams.endsOn, publishAt: exams.publishAt, termId: exams.termId, scaleId: exams.scaleId, term: terms.name })
      .from(exams)
      .leftJoin(terms, eq(exams.termId, terms.id))
      .where(and(eq(exams.schoolId, ctx.schoolId), eq(exams.yearId, ctx.year.id), canEdit ? undefined : ne(exams.status, "draft")))
      .orderBy(desc(exams.createdAt)),
    scaleOptions(ctx),
    termOptions(ctx),
  ]);
  return { rows, canEdit, scales, terms: termList, yearBs: ctx.year.bsYear };
}

export async function loadExamHeader(ctx: Ctx, id: string) {
  const exam = await getExam(ctx, id);
  const term = exam.termId ? (await getTerms(ctx.schoolId)).find((t) => t.id === exam.termId) : null;
  return { id: exam.id, name: exam.name, status: exam.status, startsOn: exam.startsOn, endsOn: exam.endsOn, term: term?.name ?? null, canSetup: ACADEMIC.includes(ctx.role) };
}

export async function loadExamSetup(ctx: Ctx, id: string) {
  const [exam, rows, grades, termList, scales] = await Promise.all([getExam(ctx, id), examSubjectRows(ctx.schoolId, id), getGrades(ctx.schoolId), termOptions(ctx), scaleOptions(ctx)]);
  const withMarks = rows.length ? await db.selectDistinct({ id: marks.examSubjectId }).from(marks).where(and(eq(marks.schoolId, ctx.schoolId), inArray(marks.examSubjectId, rows.map((r) => r.id)))) : [];
  const hasMarks = new Set(withMarks.map((m) => m.id));
  return {
    exam: { id: exam.id, name: exam.name, status: exam.status, termId: exam.termId, scaleId: exam.scaleId, startsOn: exam.startsOn, endsOn: exam.endsOn, publishAt: exam.publishAt },
    grades: grades.map((g) => ({ id: g.id, name: g.name, plusTwo: g.levelKind === "plus_two" })),
    rows: rows.map((r) => ({ id: r.id, gradeId: r.gradeId, name: r.name, theoryFull: r.theoryFull, practicalFull: r.practicalFull, heldOn: r.heldOn, locked: !!r.lockedAt, hasMarks: hasMarks.has(r.id) })),
    terms: termList,
    scales,
  };
}

export async function loadMarksIndex(ctx: Ctx, id: string) {
  const exam = await getExam(ctx, id);
  const [subjectRows, sections, mine] = await Promise.all([
    examSubjectRows(ctx.schoolId, id),
    getSections(ctx.schoolId),
    ACADEMIC.includes(ctx.role)
      ? null
      : db
          .select({ sectionId: teachingAssignments.sectionId, subjectId: teachingAssignments.subjectId })
          .from(teachingAssignments)
          .where(and(eq(teachingAssignments.schoolId, ctx.schoolId), eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.staffId, ctx.staffId ?? ""))),
  ]);
  const mineKeys = mine && new Set(mine.map((m) => `${m.sectionId}:${m.subjectId}`));
  const items = sections.flatMap((section) => subjectRows.filter((s) => s.gradeId === section.gradeId && (!mineKeys || mineKeys.has(`${section.id}:${s.subjectId}`))).map((subject) => ({ section, subject })));
  const sectionIds = [...new Set(items.map((i) => i.section.id))];
  const subjectIds = items.map((i) => i.subject.id);
  const [totals, entered] = await Promise.all([
    sectionIds.length ? db.select({ sectionId: enrollments.sectionId, n: count() }).from(enrollments).where(and(eq(enrollments.yearId, exam.yearId), inArray(enrollments.sectionId, sectionIds))).groupBy(enrollments.sectionId) : [],
    subjectIds.length
      ? db
          .select({ examSubjectId: marks.examSubjectId, sectionId: enrollments.sectionId, n: count() })
          .from(marks)
          .innerJoin(enrollments, and(eq(enrollments.studentId, marks.studentId), eq(enrollments.yearId, exam.yearId)))
          .where(and(inArray(marks.examSubjectId, subjectIds), or(isNotNull(marks.theory), isNotNull(marks.practical), eq(marks.absent, true))))
          .groupBy(marks.examSubjectId, enrollments.sectionId)
      : [],
  ]);
  const total = new Map(totals.map((t) => [t.sectionId, t.n]));
  const done = new Map(entered.map((e) => [`${e.examSubjectId}:${e.sectionId}`, e.n]));
  const groups = [...Map.groupBy(items, (i) => i.section.id).values()].map((group) => ({
    section: { id: group[0].section.id, label: group[0].section.label },
    sheets: group.map(({ section, subject }) => ({
      id: subject.id,
      name: subject.name,
      theoryFull: subject.theoryFull,
      practicalFull: subject.practicalFull,
      locked: !!subject.lockedAt,
      entered: done.get(`${subject.id}:${section.id}`) ?? 0,
      total: total.get(section.id) ?? 0,
    })),
  }));
  return { examId: id, status: exam.status, academic: ACADEMIC.includes(ctx.role), groups };
}

export async function loadMarksSheet(ctx: Ctx, id: string, subjectId: string, q: Params) {
  const exam = await getExam(ctx, id);
  const [row] = await db
    .select({ id: examSubjects.id, gradeId: examSubjects.gradeId, subjectId: examSubjects.subjectId, name: subjects.name, theoryFull: examSubjects.theoryFull, practicalFull: examSubjects.practicalFull, lockedAt: examSubjects.lockedAt })
    .from(examSubjects)
    .innerJoin(subjects, eq(examSubjects.subjectId, subjects.id))
    .where(and(eq(examSubjects.id, subjectId), eq(examSubjects.examId, id), eq(examSubjects.schoolId, ctx.schoolId)));
  const section = (await getSections(ctx.schoolId)).find((s) => s.id === one(q.section));
  if (!row || !section || section.gradeId !== row.gradeId) notFound();
  if (!(await canEnterMarks(ctx, section.id, row.subjectId))) forbidden();
  const roster = await sectionStudents(ctx.schoolId, exam.yearId, section.id);
  const [existing, electives] = await Promise.all([
    db.select().from(marks).where(and(eq(marks.schoolId, ctx.schoolId), eq(marks.examSubjectId, row.id))),
    roster.length
      ? db.select({ enrollmentId: subjectEnrollments.enrollmentId, subjectId: subjectEnrollments.subjectId }).from(subjectEnrollments).where(and(eq(subjectEnrollments.subjectId, row.subjectId), inArray(subjectEnrollments.enrollmentId, roster.map((r) => r.enrollmentId))))
      : [],
  ]);
  const taking = new Set(electives.map((e) => e.enrollmentId));
  const byStudent = new Map(existing.map((m) => [m.studentId, m]));
  return {
    title: `${row.name} · ${section.label}`,
    status: exam.status,
    locked: !!row.lockedAt,
    examSubjectId: row.id,
    theoryFull: row.theoryFull,
    practicalFull: row.practicalFull,
    readOnly: exam.status !== "marks_open" || !!row.lockedAt,
    back: `/app/exams/${id}/marks`,
    rows: roster
      .filter((s) => !electives.length || taking.has(s.enrollmentId))
      .map((s) => {
        const m = byStudent.get(s.id);
        return { studentId: s.id, rollNo: s.rollNo, name: s.name, theory: m?.theory ?? null, practical: m?.practical ?? null, absent: m?.absent ?? false };
      }),
  };
}

async function usableSections(ctx: Ctx, id: string) {
  const [sections, rows] = await Promise.all([viewableSections(ctx), examSubjectRows(ctx.schoolId, id)]);
  const grades = new Set(rows.map((s) => s.gradeId));
  return sections.filter((s) => grades.has(s.gradeId));
}

export async function loadLedgerView(ctx: Ctx, id: string, q: Params) {
  const exam = await getExam(ctx, id);
  const usable = await usableSections(ctx, id);
  const section = usable.find((s) => s.id === one(q.section)) ?? usable[0];
  if (!section) return null;
  const ledger = await loadLedger(ctx, exam.id, section.id);
  return {
    examId: exam.id,
    sectionId: section.id,
    canExport: ACADEMIC.includes(ctx.role),
    sections: usable.map((s) => ({ value: s.id, label: s.label })),
    subjects: ledger.subjects.map((s) => ({ id: s.id, name: s.name })),
    rows: ledger.rows.map((r) => ({
      studentId: r.student.id,
      rollNo: r.student.rollNo,
      name: r.student.name,
      cells: Object.fromEntries([...r.bySubject].map(([key, v]) => [key, { complete: v.complete, absent: v.absent, ng: v.ng, total: v.total, letter: v.letter, gpa: v.gpa }])),
      total: r.overall.complete ? r.overall.total : null,
      full: r.overall.full,
      gpa: r.overall.gpa,
      letter: r.overall.letter,
      ng: r.overall.ng,
      rank: r.rank,
    })),
  };
}

export async function loadReportCards(ctx: Ctx, id: string, q: Params) {
  const exam = await getExam(ctx, id);
  const usable = await usableSections(ctx, id);
  const sectionParam = one(q.section);
  const studentParam = one(q.student);
  const section = usable.find((s) => s.id === sectionParam) ?? (usable.length === 1 || !ACADEMIC.includes(ctx.role) ? usable[0] : undefined);
  const base = { examName: exam.name, published: exam.status === "published", sections: usable.map((s) => ({ value: s.id, label: s.label })), studentId: studentParam ?? null };
  if (!section) return { ...base, sectionId: null, cards: [] as CardData[] };

  const ledger = await loadLedger(ctx, id, section.id);
  const picked = studentParam ? ledger.rows.filter((r) => r.student.id === studentParam) : ledger.rows;
  const studentIds = picked.map((r) => r.student.id);
  const term = exam.termId ? (await db.select().from(terms).where(and(eq(terms.id, exam.termId), eq(terms.schoolId, ctx.schoolId))))[0] : undefined;
  const from = term?.startsOn ?? ctx.year.startsOn;
  const to = term?.endsOn ?? ctx.year.endsOn;
  const basic = section.levelKind === "basic" || section.levelKind === "pre_primary";

  const [[profile], dobs, sessions, casRows] = await Promise.all([
    db.select().from(schoolProfile).where(eq(schoolProfile.schoolId, ctx.schoolId)),
    studentIds.length ? db.select({ id: students.id, dob: students.dob }).from(students).where(inArray(students.id, studentIds)) : [],
    db
      .select({ id: attendanceSessions.id })
      .from(attendanceSessions)
      .where(and(eq(attendanceSessions.schoolId, ctx.schoolId), eq(attendanceSessions.sectionId, section.id), isNull(attendanceSessions.periodId), gte(attendanceSessions.on, from), lte(attendanceSessions.on, to))),
    basic && term && studentIds.length
      ? db
          .select({ studentId: casRecords.studentId, subject: subjects.name, indicator: casRecords.indicator, rating: casRecords.rating })
          .from(casRecords)
          .innerJoin(subjects, eq(casRecords.subjectId, subjects.id))
          .where(and(eq(casRecords.schoolId, ctx.schoolId), eq(casRecords.termId, term.id), inArray(casRecords.studentId, studentIds)))
          .orderBy(subjects.name, casRecords.indicator)
      : [],
  ]);
  const present = sessions.length
    ? await db
        .select({ studentId: attendanceMarks.studentId, n: count() })
        .from(attendanceMarks)
        .where(and(inArray(attendanceMarks.sessionId, sessions.map((s) => s.id)), inArray(attendanceMarks.status, ["present", "late"])))
        .groupBy(attendanceMarks.studentId)
    : [];
  const presentBy = new Map(present.map((p) => [p.studentId, p.n]));
  const dobBy = new Map(dobs.map((d) => [d.id, d.dob]));
  const [logoUrl, signatureUrl] = await Promise.all([fileUrl(profile?.logoKey ?? ctx.school.logo), fileUrl(profile?.principalSignatureKey)]);

  const cards: CardData[] = picked.map((r) => ({
    school: { name: ctx.school.name, address: profile?.address ?? null, phone: profile?.phone ?? null, email: profile?.email ?? null, logoUrl, signatureUrl },
    examName: exam.name,
    termName: term?.name ?? null,
    yearBs: ctx.year.bsYear,
    kind: section.levelKind,
    sectionLabel: section.label,
    student: { id: r.student.id, name: r.student.name, admissionNo: r.student.admissionNo, rollNo: r.student.rollNo, dob: dobBy.get(r.student.id) ?? null },
    subjects: ledger.subjects.filter((s) => r.bySubject.has(s.id)).map((s) => ({ id: s.id, name: s.name, code: s.code, creditHours: s.creditHours, result: r.bySubject.get(s.id)! })),
    overall: r.overall,
    rank: r.rank,
    attendance: sessions.length ? { present: presentBy.get(r.student.id) ?? 0, total: sessions.length } : null,
    cas: casRows.filter((c) => c.studentId === r.student.id),
  }));
  return { ...base, sectionId: section.id, cards };
}

export async function loadCas(ctx: Ctx, q: Params) {
  const [sections, allTerms] = await Promise.all([viewableSections(ctx), getTerms(ctx.schoolId)]);
  const basic = sections.filter((s) => s.levelKind === "basic" || s.levelKind === "pre_primary");
  const termList = allTerms.filter((t) => t.yearId === ctx.year.id);
  if (!basic.length || !termList.length) return { empty: termList.length ? ("sections" as const) : ("terms" as const) };
  const term = termList.find((t) => t.id === one(q.term)) ?? termList[0];
  const section = basic.find((s) => s.id === one(q.section)) ?? basic[0];
  const subjectOptions = await db
    .select({ id: subjects.id, name: subjects.name })
    .from(gradeSubjects)
    .innerJoin(subjects, eq(gradeSubjects.subjectId, subjects.id))
    .where(and(eq(gradeSubjects.schoolId, ctx.schoolId), eq(gradeSubjects.gradeId, section.gradeId)))
    .orderBy(subjects.name);
  const subject = subjectOptions.find((s) => s.id === one(q.subject)) ?? subjectOptions[0];
  const roster = await sectionStudents(ctx.schoolId, ctx.year.id, section.id);
  const records =
    subject && roster.length
      ? await db
          .select({ studentId: casRecords.studentId, indicator: casRecords.indicator, rating: casRecords.rating })
          .from(casRecords)
          .where(and(eq(casRecords.schoolId, ctx.schoolId), eq(casRecords.termId, term.id), eq(casRecords.subjectId, subject.id), inArray(casRecords.studentId, roster.map((r) => r.id))))
      : [];
  return {
    empty: null,
    sheet: {
    termId: term.id,
    sectionId: section.id,
    subjectId: subject?.id ?? "",
    terms: termList.map((t) => ({ value: t.id, label: t.name })),
    sections: basic.map((s) => ({ value: s.id, label: s.label })),
    subjects: subjectOptions.map((s) => ({ value: s.id, label: s.name })),
    students: roster.map((s) => ({ id: s.id, rollNo: s.rollNo, name: s.name })),
    indicators: [...new Set(records.map((r) => r.indicator))].sort(),
    ratings: Object.fromEntries(records.map((r) => [`${r.studentId}|${r.indicator}`, r.rating])),
    },
  };
}
