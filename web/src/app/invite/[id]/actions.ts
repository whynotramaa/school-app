"use server";

import { headers } from "next/headers";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { invitation, staff, students } from "@/db/schema";
import { auth } from "@/lib/auth";
import type { ActionResult } from "@campus/core/result";
import { requireSession } from "@/server/context";

export async function acceptInvite(id: string): Promise<ActionResult> {
  const session = await requireSession();
  const [invite] = await db.select().from(invitation).where(eq(invitation.id, id));
  if (!invite || invite.status !== "pending" || invite.expiresAt < new Date()) return { ok: false, error: "This invitation has expired. Ask your school to send a new one." };
  if (invite.email.toLowerCase() !== session.user.email.toLowerCase()) return { ok: false, error: `This invitation is for ${invite.email}. Sign in with that email to accept it.` };

  const requestHeaders = await headers();
  await auth.api.acceptInvitation({ body: { invitationId: id }, headers: requestHeaders });
  await auth.api.setActiveOrganization({ body: { organizationId: invite.organizationId }, headers: requestHeaders });
  const linked = invite.role === "student" ? students : staff;
  await db
    .update(linked)
    .set({ userId: session.user.id })
    .where(and(eq(linked.schoolId, invite.organizationId), eq(linked.email, invite.email), isNull(linked.userId)));
  return { ok: true, data: null };
}
