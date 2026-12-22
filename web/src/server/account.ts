import "server-only";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { invitation, organization, staff, students } from "@/db/schema";
import type { ActionResult } from "@campus/core/result";
import { ROLES, type Role } from "@campus/core/roles";
import { loadSchoolContext } from "@/server/context";

export async function accountState(): Promise<ActionResult<Awaited<ReturnType<typeof state>>>> {
  return { ok: true, data: await state() };
}

async function state() {
  const ctx = await loadSchoolContext();
  if (!ctx) redirect("/login");
  const { user } = ctx.session;
  const role = ctx.school ? ctx.role : null;
  const [invites, [person]] = await Promise.all([
    db
      .select({ id: invitation.id, role: invitation.role, school: organization.name, expiresAt: invitation.expiresAt })
      .from(invitation)
      .innerJoin(organization, eq(invitation.organizationId, organization.id))
      .where(and(eq(invitation.email, user.email.toLowerCase()), eq(invitation.status, "pending"), gt(invitation.expiresAt, new Date()))),
    ctx.school && ctx.studentId
      ? db.select({ gender: students.gender }).from(students).where(eq(students.id, ctx.studentId))
      : ctx.school && ctx.staffId
        ? db.select({ gender: staff.gender }).from(staff).where(eq(staff.id, ctx.staffId))
        : [],
  ]);
  return {
    user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null, gender: person?.gender ?? null },
    memberships: ctx.memberships.map((m) => ({ schoolId: m.schoolId, name: m.name, role: m.role as Role, roleLabel: ROLES[m.role as Role] ?? m.role })),
    school: ctx.school,
    role,
    roles: ctx.school ? ctx.roles : [],
    roleLabel: role ? ROLES[role] : null,
    year: ctx.year ? { id: ctx.year.id, bsYear: ctx.year.bsYear } : null,
    invites: invites.map((i) => ({ id: i.id, school: i.school, role: ROLES[i.role as Role] ?? i.role, expiresAt: i.expiresAt.toISOString() })),
  };
}
