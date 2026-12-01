"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invitation, member, sections, staff, subjects, teachingAssignments } from "@/db/schema";
import { auth } from "@/lib/auth";
import { joinRoles, LEADERS, STAFF_ROLES, type Role } from "@campus/core/roles";
import { optionalDate, optionalText, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { normalizePhone } from "@/server/people";
import { ownedIds } from "@/server/scoped";

const role = z.enum(STAFF_ROLES as [string, ...string[]]);
const gender = z.enum(["female", "male", "other"]).nullable().optional().or(z.literal("").transform(() => null));
const email = z.preprocess((v) => (v ? String(v).trim().toLowerCase() : null), z.email("Enter a valid email").nullable());

async function invite(schoolId: string, address: string, roleName: string) {
  await auth.api.createInvitation({ body: { email: address, role: roleName as "teacher", organizationId: schoolId, resend: true }, headers: await headers() });
}

export const addStaff = action(
  [...LEADERS, "office"],
  z.object({ name: requiredText("Enter a name"), gender, email, phone: optionalText, designation: optionalText, joinedOn: optionalDate, role, sendInvite: z.preprocess((v) => v === "on", z.boolean()) }),
  async ({ role: roleName, sendInvite, ...values }, ctx) => {
    if (roleName === "owner" && ctx.role !== "owner") throw new UserError("Only the owner can add another owner.");
    if (sendInvite && !values.email) throw new UserError("Add an email address to send an invitation.");
    const [row] = await db.insert(staff).values({ ...values, phone: normalizePhone(values.phone), schoolId: ctx.schoolId }).returning({ id: staff.id });
    if (sendInvite && values.email) await invite(ctx.schoolId, values.email, roleName);
    revalidatePath("/app/staff");
    return { id: row.id, invited: sendInvite };
  },
);

export const updateStaff = action(
  [...LEADERS, "office"],
  z.object({ id: uuid, name: requiredText("Enter a name"), gender, email, phone: optionalText, designation: optionalText, joinedOn: optionalDate }),
  async ({ id, ...values }, ctx) => {
    const updated = await db.update(staff).set({ ...values, phone: normalizePhone(values.phone) }).where(and(eq(staff.id, id), eq(staff.schoolId, ctx.schoolId))).returning({ id: staff.id });
    if (!updated.length) throw new UserError("That staff member no longer exists.");
    revalidatePath(`/app/staff/${id}`);
    return null;
  },
);

export const sendStaffInvite = action(LEADERS, z.object({ id: uuid, role }), async ({ id, role: roleName }, ctx) => {
  const [person] = await db.select().from(staff).where(and(eq(staff.id, id), eq(staff.schoolId, ctx.schoolId)));
  if (!person?.email) throw new UserError("Add an email address first.");
  if (person.userId) throw new UserError(`${person.name} can already sign in.`);
  await invite(ctx.schoolId, person.email, roleName);
  revalidatePath(`/app/staff/${id}`);
  return null;
});

export const changeRole = action(LEADERS, z.object({ id: uuid, role, alsoTeaches: z.boolean().optional() }), async ({ id, role: roleName, alsoTeaches }, ctx) => {
  const [person] = await db.select().from(staff).where(and(eq(staff.id, id), eq(staff.schoolId, ctx.schoolId)));
  if (!person?.userId) throw new UserError("This person hasn't accepted their invitation yet.");
  if (person.userId === ctx.userId) throw new UserError("You can't change your own role.");
  if ((roleName === "owner" || roleName === "principal") && ctx.role !== "owner") throw new UserError("Only the owner can grant owner or principal access.");
  await db.transaction(async (tx) => {
    const [before] = await tx.update(member).set({ role: joinRoles(roleName as Role, !!alsoTeaches) }).where(and(eq(member.organizationId, ctx.schoolId), eq(member.userId, person.userId!))).returning();
    await audit(tx, ctx, "member", person.userId!, "role_change", { role: before?.role }, { role: joinRoles(roleName as Role, !!alsoTeaches) });
  });
  revalidatePath(`/app/staff/${id}`);
  return null;
});

export const setStaffStatus = action(LEADERS, z.object({ id: uuid, status: z.enum(["active", "on_leave", "left"]) }), async ({ id, status }, ctx) => {
  const [person] = await db.select().from(staff).where(and(eq(staff.id, id), eq(staff.schoolId, ctx.schoolId)));
  if (!person) throw new UserError("That staff member no longer exists.");
  if (person.userId === ctx.userId) throw new UserError("You can't change your own status.");
  await db.transaction(async (tx) => {
    await tx.update(staff).set({ status }).where(eq(staff.id, id));
    if (status === "left") {
      if (person.userId) await tx.delete(member).where(and(eq(member.organizationId, ctx.schoolId), eq(member.userId, person.userId)));
      if (person.email) await tx.update(invitation).set({ status: "canceled" }).where(and(eq(invitation.organizationId, ctx.schoolId), eq(invitation.email, person.email), eq(invitation.status, "pending")));
    }
    await audit(tx, ctx, "staff", id, "status", { status: person.status }, { status });
  });
  revalidatePath("/app/staff");
  revalidatePath(`/app/staff/${id}`);
  return null;
});

export const assignTeaching = action(LEADERS.concat("coordinator"), z.object({ staffId: uuid, sectionId: uuid, subjectId: uuid }), async (values, ctx) => {
  if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
  await ownedIds(staff, ctx, [values.staffId]);
  await ownedIds(sections, ctx, [values.sectionId]);
  await ownedIds(subjects, ctx, [values.subjectId]);
  await db
    .insert(teachingAssignments)
    .values({ ...values, schoolId: ctx.schoolId, yearId: ctx.year.id })
    .onConflictDoUpdate({ target: [teachingAssignments.yearId, teachingAssignments.sectionId, teachingAssignments.subjectId], set: { staffId: values.staffId } });
  revalidatePath(`/app/staff/${values.staffId}`);
  return null;
});

export const unassignTeaching = action(LEADERS.concat("coordinator"), z.object({ id: uuid }), async ({ id }, ctx) => {
  const [row] = await db.delete(teachingAssignments).where(and(eq(teachingAssignments.id, id), eq(teachingAssignments.schoolId, ctx.schoolId))).returning({ staffId: teachingAssignments.staffId });
  if (row) revalidatePath(`/app/staff/${row.staffId}`);
  return null;
});
