"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, max, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { casRecords, enrollments, examSubjects, exams, gradeSubjects, grades, gradingScales, guardians, marks, sections, studentGuardians, students, subjects, terms } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { ACADEMIC, TEACHING } from "@campus/core/roles";
import { ids, optionalDate, optionalText, optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { toXlsx } from "@/server/excel";
import { canEnterMarks, canViewSection, getExam, loadLedger } from "@/server/exams";
import { formatMark } from "@campus/core/grading";
import { enqueue } from "@/server/jobs";
import { getSections } from "@/server/queries";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";

const refresh = () => revalidatePath("/app/exams", "layout");

export const saveExam = action(
  ACADEMIC,
  z.object({ id: optionalUuid, name: requiredText("Enter a name"), termId: optionalUuid, scaleId: uuid, startsOn: optionalDate, endsOn: optionalDate }),
  async ({ id, ...values }, ctx) => {
    if (values.startsOn && values.endsOn && values.endsOn < values.startsOn) throw new UserError("The end date can't be before the start date.");
    await ownedIds(gradingScales, ctx, [values.scaleId]);
    await ownedIds(terms, ctx, values.termId ? [values.termId] : []);
    if (id) {
      const updated = await db.update(exams).set(values).where(and(eq(exams.id, id), eq(exams.schoolId, ctx.schoolId))).returning({ id: exams.id });
      if (!updated.length) throw new UserError("That exam no longer exists.");
      refresh();
      return { id };
    }
    const examId = await saveScoped(exams, ctx, undefined, { ...values, yearId: ctx.year.id });
    refresh();
    return { id: examId };
  },
);

export const deleteExam = action(ACADEMIC, z.object({ id: uuid }), async ({ id }, ctx) => {
  const exam = await getExam(ctx, id);
  if (exam.status !== "draft") throw new UserError("Only draft exams can be deleted.");
  const subjectIds = (await db.select({ id: examSubjects.id }).from(examSubjects).where(eq(examSubjects.examId, id))).map((s) => s.id);
  if (subjectIds.length) {
    const [any] = await db.select({ id: marks.id }).from(marks).where(inArray(marks.examSubjectId, subjectIds)).limit(1);
    if (any) throw new UserError("This exam has marks. Marks are never deleted.");
    await db.delete(examSubjects).where(and(eq(examSubjects.examId, id), eq(examSubjects.schoolId, ctx.schoolId)));
  }
  await removeScoped(exams, ctx, id);
  refresh();
  return null;
});

export const addExamGrades = action(ACADEMIC, z.object({ examId: uuid, gradeIds: ids.refine((v) => v.length > 0, "Pick at least one grade") }), async ({ examId, gradeIds }, ctx) => {
  const exam = await getExam(ctx, examId);
  if (exam.status === "published") throw new UserError("Published exams can't be changed.");
  await ownedIds(grades, ctx, gradeIds);
  const links = await db
    .select({ gradeId: gradeSubjects.gradeId, subjectId: gradeSubjects.subjectId, theoryFull: subjects.theoryFull, practicalFull: subjects.practicalFull })
    .from(gradeSubjects)
    .innerJoin(subjects, eq(gradeSubjects.subjectId, subjects.id))
    .where(and(eq(gradeSubjects.schoolId, ctx.schoolId), inArray(gradeSubjects.gradeId, gradeIds)));
  if (!links.length) throw new UserError("Those grades have no subjects yet. Add them in setup first.");
  const unique = [...new Map(links.map((l) => [`${l.gradeId}:${l.subjectId}`, l])).values()];
  await db.insert(examSubjects).values(unique.map((l) => ({ ...l, schoolId: ctx.schoolId, examId }))).onConflictDoNothing();
  refresh();
  return null;
});

export const saveExamSubject = action(
  ACADEMIC,
  z.object({ id: uuid, theoryFull: z.coerce.number().int().min(0).max(200), practicalFull: z.coerce.number().int().min(0).max(200), heldOn: optionalDate }),
  async ({ id, ...values }, ctx) => {
    if (values.theoryFull + values.practicalFull <= 0) throw new UserError("Full marks must be above zero.");
    const [row] = await db
      .select({ lockedAt: examSubjects.lockedAt, status: exams.status })
      .from(examSubjects)
      .innerJoin(exams, eq(examSubjects.examId, exams.id))
      .where(and(eq(examSubjects.id, id), eq(examSubjects.schoolId, ctx.schoolId)));
    if (!row) throw new UserError("That subject no longer exists.");
    if (row.lockedAt || row.status === "published") throw new UserError("Locked subjects can't be changed. Reopen marks first.");
    const [top] = await db
      .select({ theory: max(marks.theory), practical: max(marks.practical) })
      .from(marks)
      .where(eq(marks.examSubjectId, id));
    if ((top?.theory ?? 0) > values.theoryFull || (top?.practical ?? 0) > values.practicalFull) throw new UserError("Some entered marks are higher than these full marks.");
    await db.update(examSubjects).set(values).where(and(eq(examSubjects.id, id), eq(examSubjects.schoolId, ctx.schoolId)));
    refresh();
    return null;
  },
);

export const removeExamSubject = action(ACADEMIC, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [row] = await db
    .select({ lockedAt: examSubjects.lockedAt, status: exams.status })
    .from(examSubjects)
    .innerJoin(exams, eq(examSubjects.examId, exams.id))
    .where(and(eq(examSubjects.id, id), eq(examSubjects.schoolId, ctx.schoolId)));
  if (!row) throw new UserError("That subject no longer exists.");
  if (row.lockedAt || row.status === "locked" || row.status === "published") throw new UserError("Locked subjects can't be removed. Reopen marks first.");
  const [any] = await db.select({ id: marks.id }).from(marks).where(and(eq(marks.examSubjectId, id), eq(marks.schoolId, ctx.schoolId))).limit(1);
  if (any) throw new UserError("Marks exist for this subject. Marks are never deleted.");
  await removeScoped(examSubjects, ctx, id);
  refresh();
  return null;
});

export const setExamStatus = action(ACADEMIC, z.object({ id: uuid, to: z.enum(["marks_open", "locked", "draft"]) }), async ({ id, to }, ctx) => {
  const exam = await getExam(ctx, id);
  const allowed = { draft: ["marks_open"], marks_open: ["locked", "draft"], locked: ["marks_open"], published: [] }[exam.status] as string[];
  if (!allowed.includes(to)) throw new UserError("That change isn't available from the exam's current stage.");
  if (to === "marks_open" && exam.status === "draft") {
    const [any] = await db.select({ id: examSubjects.id }).from(examSubjects).where(eq(examSubjects.examId, id)).limit(1);
    if (!any) throw new UserError("Add grades and subjects before opening marks.");
  }
  await db.transaction(async (tx) => {
    await tx.update(exams).set({ status: to }).where(and(eq(exams.id, id), eq(exams.schoolId, ctx.schoolId)));
    if (to === "locked") await tx.update(examSubjects).set({ lockedAt: new Date() }).where(and(eq(examSubjects.examId, id), isNull(examSubjects.lockedAt)));
    if (to === "marks_open" && exam.status === "locked") await tx.update(examSubjects).set({ lockedAt: null }).where(eq(examSubjects.examId, id));
    await audit(tx, ctx, "exam", id, `status_${to}`, { status: exam.status }, { status: to });
  });
  refresh();
  return null;
});

export const lockExamSubject = action(ACADEMIC, z.object({ id: uuid, locked: z.boolean() }), async ({ id, locked }, ctx) => {
  const [row] = await db
    .select({ lockedAt: examSubjects.lockedAt, status: exams.status })
    .from(examSubjects)
    .innerJoin(exams, eq(examSubjects.examId, exams.id))
    .where(and(eq(examSubjects.id, id), eq(examSubjects.schoolId, ctx.schoolId)));
  if (!row) throw new UserError("That subject no longer exists.");
  if (row.status !== "marks_open") throw new UserError("Marks must be open to lock or unlock a subject.");
  await db.transaction(async (tx) => {
    await tx.update(examSubjects).set({ lockedAt: locked ? new Date() : null }).where(and(eq(examSubjects.id, id), eq(examSubjects.schoolId, ctx.schoolId)));
    await audit(tx, ctx, "exam_subject", id, locked ? "lock" : "unlock", { lockedAt: row.lockedAt }, { locked });
  });
  refresh();
  return null;
});

export const publishExam = action(ACADEMIC, z.object({ id: uuid, publishAt: optionalText }), async ({ id, publishAt }, ctx) => {
  const exam = await getExam(ctx, id);
  if (exam.status !== "locked") throw new UserError("Lock all marks before publishing.");
  const when = publishAt ? new Date(`${publishAt}:00+05:45`) : new Date();
  if (Number.isNaN(when.getTime())) throw new UserError("Pick a valid publish date and time.");

  const recipients = await db
    .selectDistinct({ studentId: students.id, student: students.name, guardianId: guardians.id, email: guardians.email })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .innerJoin(examSubjects, and(eq(examSubjects.gradeId, sections.gradeId), eq(examSubjects.examId, id)))
    .innerJoin(studentGuardians, eq(studentGuardians.studentId, students.id))
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, exam.yearId), eq(students.status, "active"), sql`${guardians.email} is not null`));

  await db.transaction(async (tx) => {
    await tx.update(exams).set({ status: "published", publishAt: when }).where(and(eq(exams.id, id), eq(exams.schoolId, ctx.schoolId)));
    await audit(tx, ctx, "exam", id, "publish", { status: exam.status }, { status: "published", publishAt: when });
    for (const r of recipients) {
      await enqueue(
        tx,
        "email",
        {
          to: r.email!,
          subject: `${exam.name} results are out for ${r.student}`,
          html: emailLayout(`${escapeHtml(exam.name)} results are out`, `<p>The results for ${escapeHtml(r.student)} are now available. Contact the school office if you have questions.</p>`),
        },
        { runAt: when, dedupeKey: `exam-published:${id}:${r.studentId}:${r.guardianId}` },
      );
    }
  });
  refresh();
  return { emails: recipients.length };
});

const within = (value: number | null, full: number, label: string) => {
  if (value != null && value > full) throw new UserError(`${label} marks can't be over ${full}.`);
  return value;
};

export const saveMark = action(
  TEACHING,
  z.object({ examSubjectId: uuid, studentId: uuid, theory: z.number().min(0).nullable(), practical: z.number().min(0).nullable(), absent: z.boolean() }),
  async (input, ctx) => {
    const [es] = await db
      .select({ id: examSubjects.id, examId: examSubjects.examId, gradeId: examSubjects.gradeId, subjectId: examSubjects.subjectId, theoryFull: examSubjects.theoryFull, practicalFull: examSubjects.practicalFull, lockedAt: examSubjects.lockedAt, status: exams.status, yearId: exams.yearId })
      .from(examSubjects)
      .innerJoin(exams, eq(examSubjects.examId, exams.id))
      .where(and(eq(examSubjects.id, input.examSubjectId), eq(examSubjects.schoolId, ctx.schoolId)));
    if (!es) throw new UserError("That subject no longer exists.");
    if (es.status !== "marks_open") throw new UserError("Marks are not open for this exam.");
    if (es.lockedAt) throw new UserError("This subject is locked. Ask the coordinator to unlock it.");

    const [enrolled] = await db
      .select({ sectionId: enrollments.sectionId, gradeId: sections.gradeId })
      .from(enrollments)
      .innerJoin(sections, eq(enrollments.sectionId, sections.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.studentId, input.studentId), eq(enrollments.yearId, es.yearId)));
    if (!enrolled || enrolled.gradeId !== es.gradeId) throw new UserError("That student isn't in this exam's grade.");
    if (!(await canEnterMarks(ctx, enrolled.sectionId, es.subjectId))) throw new UserError("You don't teach this subject in that section.");

    const values = {
      theory: input.absent ? null : within(input.theory, es.theoryFull, "Theory"),
      practical: input.absent || es.practicalFull === 0 ? null : within(input.practical, es.practicalFull, "Practical"),
      absent: input.absent,
    };

    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(marks).where(and(eq(marks.examSubjectId, es.id), eq(marks.studentId, input.studentId)));
      if (before) {
        await tx.update(marks).set({ ...values, enteredBy: ctx.userId }).where(eq(marks.id, before.id));
        await audit(tx, ctx, "mark", before.id, "update", { theory: before.theory, practical: before.practical, absent: before.absent }, values);
      } else {
        const [row] = await tx.insert(marks).values({ ...values, schoolId: ctx.schoolId, examSubjectId: es.id, studentId: input.studentId, enteredBy: ctx.userId }).returning({ id: marks.id });
        await audit(tx, ctx, "mark", row.id, "create", null, values);
      }
    });
    return null;
  },
);

export const saveCas = action(
  TEACHING,
  z.object({ termId: uuid, sectionId: uuid, subjectId: uuid, studentId: uuid, indicator: requiredText("Enter an indicator"), rating: z.number().int().min(1).max(4).nullable() }),
  async ({ termId, sectionId, subjectId, studentId, indicator, rating }, ctx) => {
    if (!(await canViewSection(ctx, sectionId)) && !(await canEnterMarks(ctx, sectionId, subjectId))) throw new UserError("You can't enter CAS for this class.");
    await ownedIds(terms, ctx, [termId]);
    await ownedIds(subjects, ctx, [subjectId]);
    const [enrolled] = await db
      .select({ id: enrollments.id })
      .from(enrollments)
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.studentId, studentId), eq(enrollments.sectionId, sectionId), eq(enrollments.yearId, ctx.year.id)));
    if (!enrolled) throw new UserError("That student isn't in this section.");
    const key = and(eq(casRecords.schoolId, ctx.schoolId), eq(casRecords.termId, termId), eq(casRecords.studentId, studentId), eq(casRecords.subjectId, subjectId), eq(casRecords.indicator, indicator));
    if (rating == null) await db.delete(casRecords).where(key);
    else await db.insert(casRecords).values({ schoolId: ctx.schoolId, termId, studentId, subjectId, indicator, rating }).onConflictDoUpdate({ target: [casRecords.termId, casRecords.studentId, casRecords.subjectId, casRecords.indicator], set: { rating } });
    return null;
  },
);

export const exportLedger = action(ACADEMIC, z.object({ examId: uuid, sectionId: uuid }), async ({ examId, sectionId }, ctx) => {
  const ledger = await loadLedger(ctx, examId, sectionId);
  const subjectColumns = ledger.subjects.map((s) => ({
    header: s.name,
    value: (r: (typeof ledger.rows)[number]) => {
      const res = r.bySubject.get(s.id);
      return res ? (res.absent ? "ABS" : res.complete ? `${formatMark(res.total)} (${res.letter})` : "") : "";
    },
  }));
  return toXlsx(
    `${ledger.section.label}`.slice(0, 30),
    [
      { header: "Roll", value: (r) => r.student.rollNo, width: 8 },
      { header: "Student", value: (r) => r.student.name, width: 28 },
      ...subjectColumns,
      { header: "Total", value: (r) => (r.overall.complete ? r.overall.total : "") },
      { header: "Percent", value: (r) => (r.overall.complete ? r.overall.percent : "") },
      { header: "GPA", value: (r) => r.overall.gpa },
      { header: "Grade", value: (r) => r.overall.letter },
      { header: "NG", value: (r) => (r.overall.ng ? "Yes" : "") },
      { header: "Rank", value: (r) => r.rank },
    ],
    ledger.rows,
  );
});

export const exportNebInternal = action(ACADEMIC, z.object({ examId: uuid }), async ({ examId }, ctx) => {
  const all = await getSections(ctx.schoolId);
  const plusTwo = all.filter((s) => s.levelKind === "plus_two");
  if (!plusTwo.length) throw new UserError("There are no +2 sections to export.");
  const ledgers = await Promise.all(plusTwo.map((s) => loadLedger(ctx, examId, s.id)));
  const rows = ledgers.flatMap((l) =>
    l.rows.flatMap((r) =>
      l.subjects
        .filter((s) => s.practicalFull > 0 && r.bySubject.has(s.id))
        .map((s) => ({ student: r.student, subject: s, result: r.bySubject.get(s.id)! })),
    ),
  );
  if (!rows.length) throw new UserError("No +2 subjects with practical or internal marks in this exam.");
  return toXlsx(
    "Internal marks",
    [
      { header: "Symbol no", value: (r) => r.student.admissionNo },
      { header: "Student name", value: (r) => r.student.name, width: 28 },
      { header: "Subject code", value: (r) => r.subject.code },
      { header: "Subject", value: (r) => r.subject.name, width: 24 },
      { header: "Internal/practical marks", value: (r) => (r.result.absent ? "ABS" : r.result.practical) },
      { header: "Full marks", value: (r) => r.subject.practicalFull },
    ],
    rows,
  );
});
