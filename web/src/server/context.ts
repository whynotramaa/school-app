import "server-only";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { and, asc, eq, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, member, organization, schoolProfile, staff, students } from "@/db/schema";
import { auth } from "@/lib/auth";
import { once } from "@/server/once";
import { parseRoles, type Role } from "@campus/core/roles";

export const getSession = once(async () => auth.api.getSession({ headers: await headers() }));

export const loadSchoolContext = once(async () => {
  const session = await getSession();
  if (!session) return null;
  const rows = await db
    .select({
      schoolId: organization.id,
      name: organization.name,
      slug: organization.slug,
      logo: organization.logo,
      role: member.role,
      staffId: staff.id,
      studentId: students.id,
      brandColor: schoolProfile.brandColor,
      year: academicYears,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .leftJoin(staff, and(eq(staff.schoolId, member.organizationId), eq(staff.userId, member.userId)))
    .leftJoin(students, and(eq(students.schoolId, member.organizationId), eq(students.userId, member.userId)))
    .leftJoin(schoolProfile, eq(schoolProfile.schoolId, member.organizationId))
    .leftJoin(academicYears, and(eq(academicYears.schoolId, member.organizationId), eq(academicYears.isCurrent, true)))
    .where(and(eq(member.userId, session.user.id), or(isNull(staff.status), ne(staff.status, "left"))))
    .orderBy(asc(member.createdAt));
  const seen = new Set<string>();
  const full = rows.filter((r) => !seen.has(r.schoolId) && seen.add(r.schoolId));
  const memberships = full.map(({ schoolId, name, slug, logo, role }) => ({ schoolId, name, slug, logo, role }));
  const active = full.find((m) => m.schoolId === session.session.activeOrganizationId) ?? full[0];
  if (!active) return { session, memberships, school: null };
  return {
    session,
    memberships,
    school: {
      id: active.schoolId,
      name: active.name,
      slug: active.slug,
      logo: active.logo,
      brandColor: active.brandColor ?? "#349dff",
    },
    role: parseRoles(active.role)[0] ?? ("teacher" as Role),
    roles: parseRoles(active.role),
    staffId: active.staffId ?? null,
    studentId: active.studentId ?? null,
    year: active.year ?? null,
  };
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireSchool(allowed?: readonly Role[]) {
  const ctx = await loadSchoolContext();
  if (!ctx) redirect("/login");
  if (!ctx.school) redirect("/onboarding");
  if (allowed && !ctx.roles!.some((r) => allowed.includes(r))) forbidden();
  return {
    userId: ctx.session.user.id,
    user: ctx.session.user,
    school: ctx.school,
    schoolId: ctx.school.id,
    role: ctx.role!,
    roles: ctx.roles!,
    teaches: ctx.roles!.includes("teacher"),
    oversees: ctx.roles!.includes("coordinator"),
    staffId: ctx.staffId!,
    studentId: ctx.studentId,
    year: ctx.year!,
    memberships: ctx.memberships,
  };
}

export type Ctx = Awaited<ReturnType<typeof requireSchool>>;

export async function requireYear(allowed?: readonly Role[]) {
  const ctx = await requireSchool(allowed);
  if (!ctx.year) redirect("/app/setup/years?missing=1");
  return ctx;
}
