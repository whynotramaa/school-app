import "server-only";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { diaryNotes, homework, staff, subjects } from "@/db/schema";
import { ACADEMIC } from "@campus/core/roles";
import { visibleSections } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { readSplit, readTimes, sectionGuardians, teachingSubjects } from "@/server/homework";
import { listHomework } from "@/server/homework-list";

export async function loadHomework(ctx: Ctx) {
  const [rows, { sections, subjectsBySection }] = await Promise.all([listHomework(ctx), teachingSubjects(ctx)]);
  return {
    rows: rows.map((r) => ({
      id: r.id,
      sectionId: r.sectionId,
      subjectId: r.subjectId,
      section: r.section,
      subject: r.subject,
      teacher: r.teacher,
      title: r.title,
      body: r.body,
      dueOn: r.dueOn,
      attachments: r.attachments,
      readCount: r.readCount,
      guardianCount: r.guardianCount,
      canEdit: r.staffId === ctx.staffId || ACADEMIC.includes(ctx.role),
    })),
    sections: sections.map((s) => ({ value: s.id, label: s.label })),
    subjectsBySection,
  };
}

export async function loadHomeworkDetail(ctx: Ctx, id: string) {
  const [row] = await db
    .select({ h: homework, subject: subjects.name, teacher: staff.name })
    .from(homework)
    .innerJoin(subjects, eq(homework.subjectId, subjects.id))
    .leftJoin(staff, eq(homework.staffId, staff.id))
    .where(and(eq(homework.id, id), eq(homework.schoolId, ctx.schoolId)));
  if (!row) notFound();
  const { sections, subjectsBySection } = await teachingSubjects(ctx);
  const section = sections.find((s) => s.id === row.h.sectionId);
  if (!section || !subjectsBySection[row.h.sectionId]?.some((s) => s.value === row.h.subjectId)) notFound();
  const [people, times, urls] = await Promise.all([
    sectionGuardians(ctx, [row.h.sectionId]),
    readTimes(ctx, "homework", [id]),
    Promise.all(row.h.attachments.map((a) => fileUrl(a.key))),
  ]);
  const split = readSplit(people, times.get(id));
  return {
    id,
    title: row.h.title,
    body: row.h.body,
    dueOn: row.h.dueOn,
    subject: row.subject,
    teacher: row.teacher,
    section: section.label,
    attachments: row.h.attachments.map((a, i) => ({ name: a.name, url: urls[i] })),
    total: people.length,
    split,
  };
}

export async function loadDiary(ctx: Ctx) {
  const all = await visibleSections(ctx, true);
  const sections = ctx.oversees ? all : all.filter((s) => s.classTeacherId === ctx.staffId);
  const notes = sections.length
    ? await db
        .select({ id: diaryNotes.id, sectionId: diaryNotes.sectionId, on: diaryNotes.on, body: diaryNotes.body, teacher: staff.name })
        .from(diaryNotes)
        .leftJoin(staff, eq(diaryNotes.staffId, staff.id))
        .where(and(eq(diaryNotes.schoolId, ctx.schoolId), inArray(diaryNotes.sectionId, sections.map((s) => s.id))))
        .orderBy(desc(diaryNotes.on), desc(diaryNotes.createdAt))
        .limit(120)
    : [];
  const [people, times] = await Promise.all([sectionGuardians(ctx, sections.map((s) => s.id)), readTimes(ctx, "diary", notes.map((n) => n.id))]);
  const label = new Map(sections.map((s) => [s.id, s.label]));
  return {
    sections: sections.map((s) => ({ value: s.id, label: s.label })),
    notes: notes.map((n) => {
      const here = people.filter((p) => p.sectionId === n.sectionId);
      return { id: n.id, on: n.on, body: n.body, teacher: n.teacher, section: label.get(n.sectionId) ?? "", total: here.length, split: readSplit(here, times.get(n.id)) };
    }),
  };
}
