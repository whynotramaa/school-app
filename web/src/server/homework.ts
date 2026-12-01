import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { enrollments, guardians, reads, studentGuardians, teachingAssignments } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { UserError } from "@/server/action";
import { enqueue } from "@/server/jobs";
import { getSubjects, options } from "@/server/queries";
import { visibleSections } from "@/server/attendance";

export type SectionGuardian = { sectionId: string; guardianId: string; userId: string | null; name: string; email: string | null };

export async function sectionGuardians(ctx: Ctx, sectionIds: string[]) {
  if (!sectionIds.length || !ctx.year) return [] as SectionGuardian[];
  const rows = await db
    .selectDistinct({ sectionId: enrollments.sectionId, guardianId: guardians.id, userId: guardians.userId, name: guardians.name, email: guardians.email })
    .from(enrollments)
    .innerJoin(studentGuardians, eq(studentGuardians.studentId, enrollments.studentId))
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), inArray(enrollments.sectionId, sectionIds)));
  return rows;
}

export async function readTimes(ctx: Ctx, entity: "homework" | "diary", entityIds: string[]) {
  if (!entityIds.length) return new Map<string, Map<string, Date>>();
  const rows = await db
    .select({ entityId: reads.entityId, userId: reads.userId, readAt: reads.readAt })
    .from(reads)
    .where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, entity), inArray(reads.entityId, entityIds)));
  const map = new Map<string, Map<string, Date>>();
  for (const r of rows) map.set(r.entityId, (map.get(r.entityId) ?? new Map()).set(r.userId, r.readAt));
  return map;
}

export function readSplit(people: SectionGuardian[], times: Map<string, Date> | undefined) {
  const read = people.filter((g) => g.userId && times?.has(g.userId)).map((g) => ({ name: g.name, at: times!.get(g.userId!)!.toISOString() }));
  const unread = people.filter((g) => !g.userId || !times?.has(g.userId)).map((g) => ({ name: g.name, noAccount: !g.userId }));
  return { read, unread };
}

export async function teachingSubjects(ctx: Ctx) {
  const all = await getSubjects(ctx.schoolId);
  const sections = await visibleSections(ctx, true);
  const subjectsBySection: Record<string, { value: string; label: string }[]> = {};
  if (ctx.oversees) {
    for (const s of sections) subjectsBySection[s.id] = options(all, (x) => x.name);
    return { sections, subjectsBySection };
  }
  if (!ctx.staffId || !ctx.year) return { sections: [], subjectsBySection };
  const mine = await db
    .select({ sectionId: teachingAssignments.sectionId, subjectId: teachingAssignments.subjectId })
    .from(teachingAssignments)
    .where(and(eq(teachingAssignments.schoolId, ctx.schoolId), eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.staffId, ctx.staffId)));
  const names = new Map(all.map((s) => [s.id, s.name]));
  for (const m of mine) (subjectsBySection[m.sectionId] ??= []).push({ value: m.subjectId, label: names.get(m.subjectId) ?? "" });
  return { sections: sections.filter((s) => subjectsBySection[s.id]), subjectsBySection };
}

export async function assertCanPost(ctx: Ctx, sectionId: string, subjectId: string) {
  const { subjectsBySection } = await teachingSubjects(ctx);
  if (!subjectsBySection[sectionId]?.some((s) => s.value === subjectId)) throw new UserError("You can only post homework for sections and subjects you teach.");
}

export async function assertClassTeacher(ctx: Ctx, sectionId: string) {
  if (ctx.oversees) return;
  const sections = await visibleSections(ctx, true);
  if (!sections.some((s) => s.id === sectionId && s.classTeacherId === ctx.staffId)) throw new UserError("Only the class teacher can post the diary for this section.");
}

export async function notifyGuardians(tx: Tx, people: SectionGuardian[], subject: string, title: string, body: string) {
  const emails = [...new Set(people.map((g) => g.email).filter((e): e is string => !!e))];
  for (const to of emails) await enqueue(tx, "email", { to, subject, html: emailLayout(title, `<p>${escapeHtml(body).replace(/\n/g, "<br>")}</p>`) });
}

