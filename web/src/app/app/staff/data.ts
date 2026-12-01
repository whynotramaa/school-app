import "server-only";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { teachingAssignments } from "@/db/schema";
import { LEADERS } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { getSections, getSubjects } from "@/server/queries";
import { listStaff } from "@/server/staff";

export async function loadStaffList(ctx: Ctx) {
  return { rows: await listStaff(ctx.schoolId), isOwner: ctx.role === "owner" };
}

export async function loadStaffMember(ctx: Ctx, id: string) {
  const person = (await listStaff(ctx.schoolId)).find((p) => p.id === id);
  if (!person) notFound();
  const [sections, subjects, assignments] = await Promise.all([
    getSections(ctx.schoolId),
    getSubjects(ctx.schoolId),
    ctx.year ? db.select().from(teachingAssignments).where(and(eq(teachingAssignments.staffId, id), eq(teachingAssignments.yearId, ctx.year.id))) : [],
  ]);
  const sectionLabel = new Map(sections.map((s) => [s.id, s.label]));
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  return {
    person,
    isSelf: person.userId === ctx.userId,
    canManage: LEADERS.includes(ctx.role),
    isOwner: ctx.role === "owner",
    classTeacherOf: sections.filter((s) => s.classTeacherId === id).map((s) => s.label),
    assignments: assignments.map((a) => ({ id: a.id, section: sectionLabel.get(a.sectionId) ?? "", subject: subjectName.get(a.subjectId) ?? "" })),
    sectionOptions: sections.map((s) => ({ value: s.id, label: s.label })),
    subjectOptions: subjects.map((s) => ({ value: s.id, label: s.name })),
  };
}
