import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { and, asc, eq, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, member, organization, schoolProfile, staff, students } from "@/db/schema";
import { auth } from "@/lib/auth";
import { parseRoles, type Role } from "@campus/core/roles";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type SchoolContext = Awaited<ReturnType<typeof loadSchoolContext>> & {};

export const loadSchoolContext = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const memberships = await db
    .select({ schoolId: organization.id, name: organization.name, slug: organization.slug, logo: organization.logo, role: member.role })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .leftJoin(staff, and(eq(staff.schoolId, member.organizationId), eq(staff.userId, member.userId)))
    .where(and(eq(member.userId, session.user.id), or(isNull(staff.status), ne(staff.status, "left"))))
    .orderBy(asc(member.createdAt));
  const active = memberships.find((m) => m.schoolId === session.session.activeOrganizationId) ?? memberships[0];
  if (!active) return { session, memberships, school: null };
  const [[profile], [currentYear], [self], [pupil]] = await Promise.all([
    db.select().from(schoolProfile).where(eq(schoolProfile.schoolId, active.schoolId)),
    db.select().from(academicYears).where(and(eq(academicYears.schoolId, active.schoolId), eq(academicYears.isCurrent, true))),
    db.select({ id: staff.id }).from(staff).where(and(eq(staff.schoolId, active.schoolId), eq(staff.userId, session.user.id))),
    db.select({ id: students.id }).from(students).where(and(eq(students.schoolId, active.schoolId), eq(students.userId, session.user.id))),
  ]);
  return {
    session,
    memberships,
    school: {
      id: active.schoolId,
      name: active.name,
      slug: active.slug,
      logo: active.logo,
      brandColor: profile?.brandColor ?? "#349dff",
    },
    role: parseRoles(active.role)[0] ?? ("teacher" as Role),
    roles: parseRoles(active.role),
    staffId: self?.id ?? null,
    studentId: pupil?.id ?? null,
    year: currentYear ?? null,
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
