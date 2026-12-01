import "server-only";
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, leaveTypes, staff, staffLeaves, students } from "@/db/schema";
import { ACADEMIC, LEADERS } from "@campus/core/roles";
import { visibleSections } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { listStudentLeaves } from "@/server/leave";
import { getLeaveTypes } from "@/server/queries";

export async function loadStaffLeave(ctx: Ctx) {
  const isLeader = LEADERS.includes(ctx.role);
  const [types, mine, queue] = await Promise.all([
    getLeaveTypes(ctx.schoolId),
    ctx.staffId
      ? db
          .select({ id: staffLeaves.id, typeId: staffLeaves.typeId, type: leaveTypes.name, startsOn: staffLeaves.startsOn, endsOn: staffLeaves.endsOn, days: staffLeaves.days, reason: staffLeaves.reason, status: staffLeaves.status })
          .from(staffLeaves)
          .innerJoin(leaveTypes, eq(staffLeaves.typeId, leaveTypes.id))
          .where(and(eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.staffId, ctx.staffId)))
          .orderBy(desc(staffLeaves.startsOn))
      : [],
    isLeader
      ? db
          .select({ id: staffLeaves.id, name: staff.name, designation: staff.designation, type: leaveTypes.name, startsOn: staffLeaves.startsOn, endsOn: staffLeaves.endsOn, days: staffLeaves.days, reason: staffLeaves.reason, status: staffLeaves.status, staffId: staffLeaves.staffId })
          .from(staffLeaves)
          .innerJoin(staff, eq(staffLeaves.staffId, staff.id))
          .innerJoin(leaveTypes, eq(staffLeaves.typeId, leaveTypes.id))
          .where(and(eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.status, "waiting"), gte(staffLeaves.endsOn, ctx.year.startsOn), lte(staffLeaves.startsOn, ctx.year.endsOn)))
          .orderBy(staffLeaves.startsOn)
      : [],
  ]);
  const inYear = mine.filter((l) => l.status === "approved" && l.startsOn >= ctx.year.startsOn && l.startsOn <= ctx.year.endsOn);
  return {
    linked: !!ctx.staffId,
    isLeader,
    balances: types.map((t) => ({ id: t.id, name: t.name, annualDays: t.annualDays, used: inYear.filter((l) => l.typeId === t.id).reduce((sum, l) => sum + l.days, 0) })),
    mine,
    queue: queue.map(({ staffId, ...q }) => ({ ...q, own: staffId === ctx.staffId })),
  };
}

export async function loadStudentLeave(ctx: Ctx) {
  const sections = await visibleSections(ctx);
  const scoped = ctx.role !== "office" && !ACADEMIC.includes(ctx.role);
  const [leaves, people] = await Promise.all([
    listStudentLeaves(ctx),
    scoped && !sections.length
      ? []
      : db
          .select({ id: students.id, name: students.name, sectionId: enrollments.sectionId })
          .from(enrollments)
          .innerJoin(students, eq(enrollments.studentId, students.id))
          .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active"), scoped ? inArray(enrollments.sectionId, sections.map((s) => s.id)) : undefined))
          .orderBy(asc(students.name)),
  ]);
  const label = new Map(sections.map((s) => [s.id, s.label]));
  const urls = await Promise.all(leaves.map((l) => fileUrl(l.attachmentKey)));
  return {
    rows: leaves.map(({ attachmentKey, ...l }, i) => ({ ...l, attachmentUrl: urls[i] })),
    students: people.map((p) => ({ value: p.id, label: `${p.name} · ${label.get(p.sectionId) ?? ""}` })),
  };
}
