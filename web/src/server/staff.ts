import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { invitation, member, staff } from "@/db/schema";
import { parseRoles, type Role } from "@campus/core/roles";

export type Access = "member" | "invited" | "none";

export async function listStaff(schoolId: string) {
  const [people, members, invites] = await Promise.all([
    db.select().from(staff).where(eq(staff.schoolId, schoolId)).orderBy(asc(staff.name)),
    db.select({ userId: member.userId, role: member.role }).from(member).where(eq(member.organizationId, schoolId)),
    db.select({ email: invitation.email, role: invitation.role }).from(invitation).where(and(eq(invitation.organizationId, schoolId), eq(invitation.status, "pending"))),
  ]);
  const roleByUser = new Map(members.map((m) => [m.userId, m.role]));
  const inviteByEmail = new Map(invites.map((i) => [i.email.toLowerCase(), i.role as Role]));
  return people.map((p) => {
    const raw = (p.userId && roleByUser.get(p.userId)) || null;
    const parsed = parseRoles(raw);
    const role: Role | null = parsed[0] ?? (p.email && inviteByEmail.get(p.email.toLowerCase())) ?? null;
    const alsoTeaches = parsed.includes("teacher") && parsed[0] !== "teacher";
    const access: Access = p.userId && roleByUser.has(p.userId) ? "member" : p.email && inviteByEmail.has(p.email.toLowerCase()) ? "invited" : "none";
    return { ...p, role, alsoTeaches, access };
  });
}
