import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { homework, staff, subjects } from "@/db/schema";
import type { Ctx } from "@/server/context";
import { readTimes, readSplit, sectionGuardians, teachingSubjects } from "@/server/homework";

export async function listHomework(ctx: Ctx) {
  const { sections, subjectsBySection } = await teachingSubjects(ctx);
  if (!sections.length) return [];
  const rows = await db
    .select({
      id: homework.id,
      sectionId: homework.sectionId,
      subjectId: homework.subjectId,
      staffId: homework.staffId,
      title: homework.title,
      body: homework.body,
      dueOn: homework.dueOn,
      attachments: homework.attachments,
      subject: subjects.name,
      teacher: staff.name,
    })
    .from(homework)
    .innerJoin(subjects, eq(homework.subjectId, subjects.id))
    .leftJoin(staff, eq(homework.staffId, staff.id))
    .where(and(eq(homework.schoolId, ctx.schoolId), inArray(homework.sectionId, sections.map((s) => s.id))))
    .orderBy(desc(homework.dueOn), desc(homework.createdAt))
    .limit(300);
  const mine = rows.filter((r) => subjectsBySection[r.sectionId]?.some((s) => s.value === r.subjectId));
  const [people, times] = await Promise.all([sectionGuardians(ctx, sections.map((s) => s.id)), readTimes(ctx, "homework", mine.map((r) => r.id))]);
  const label = new Map(sections.map((s) => [s.id, s.label]));
  return mine.map((r) => {
    const here = people.filter((p) => p.sectionId === r.sectionId);
    const split = readSplit(here, times.get(r.id));
    return { ...r, section: label.get(r.sectionId) ?? "", guardianCount: here.length, readCount: split.read.length, ...split };
  });
}
