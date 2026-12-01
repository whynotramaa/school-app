"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { guardians, messages, ptmSlots, reads, staff, studentGuardians, students, threads, user } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { ACADEMIC, CLASSWORK } from "@campus/core/roles";
import { formatTime, minutesBetween } from "@campus/core/time";
import { formatBs } from "@campus/core/bs";
import { requiredText, time, uuid, isoDate } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import type { Ctx } from "@/server/context";
import { canSeeStudent } from "@/server/attendance";
import { toXlsx } from "@/server/excel";
import { enqueue } from "@/server/jobs";
import { listThreads, threadAccess } from "@/server/messages";
import { ownedIds } from "@/server/scoped";
import { dayOf, slotStart, timeOf } from "@/server/ptm";

const PTM_ROLES = [...CLASSWORK, "office"] as const;
const TOPICS = ["question", "meeting", "concern"] as const;

async function guardianEmail(userId: string) {
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId));
  return row?.email;
}

export const startThread = action(
  CLASSWORK,
  z.object({ studentId: uuid, guardianUserId: requiredText("Choose a guardian"), topic: z.enum(TOPICS), subject: requiredText("Add a subject"), body: requiredText("Write a message") }),
  async ({ studentId, guardianUserId, topic, subject, body }, ctx) => {
    await ownedIds(students, ctx, [studentId]);
    if (!(await canSeeStudent(ctx, studentId))) throw new UserError("You can only message guardians of students in your own sections.");
    const [link] = await db
      .select({ id: guardians.id })
      .from(studentGuardians)
      .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
      .where(and(eq(studentGuardians.schoolId, ctx.schoolId), eq(studentGuardians.studentId, studentId), eq(guardians.userId, guardianUserId)));
    if (!link) throw new UserError("That guardian isn't linked to this student.");
    const email = await guardianEmail(guardianUserId);
    const id = await db.transaction(async (tx) => {
      const [thread] = await tx.insert(threads).values({ schoolId: ctx.schoolId, studentId, guardianUserId, staffId: ctx.staffId, topic, subject }).returning({ id: threads.id });
      await tx.insert(messages).values({ schoolId: ctx.schoolId, threadId: thread.id, authorId: ctx.userId, body });
      if (email) await enqueue(tx, "email", { to: email, subject, html: emailLayout(subject, `<p>${escapeHtml(body).replace(/\n/g, "<br>")}</p><p>Reply in the Campus app.</p>`) });
      return thread.id;
    });
    revalidatePath("/app/messages");
    return { id };
  },
);

export const replyThread = action(CLASSWORK, z.object({ threadId: uuid, body: requiredText("Write a message") }), async ({ threadId, body }, ctx) => {
  const [thread] = await db.select().from(threads).where(and(eq(threads.id, threadId), threadAccess(ctx)));
  if (!thread) throw new UserError("That conversation isn't available to you.");
  if (thread.closedAt) throw new UserError("This conversation is closed. Reopen it to reply.");
  const email = await guardianEmail(thread.guardianUserId);
  await db.transaction(async (tx) => {
    await tx.insert(messages).values({ schoolId: ctx.schoolId, threadId, authorId: ctx.userId, body });
    await tx.update(threads).set({ updatedAt: new Date() }).where(eq(threads.id, threadId));
    await tx.insert(reads).values({ schoolId: ctx.schoolId, entity: "thread", entityId: threadId, userId: ctx.userId }).onConflictDoUpdate({ target: [reads.entity, reads.entityId, reads.userId], set: { readAt: new Date() } });
    if (email) await enqueue(tx, "email", { to: email, subject: `Reply: ${thread.subject}`, html: emailLayout(thread.subject, `<p>${escapeHtml(body).replace(/\n/g, "<br>")}</p><p>Reply in the Campus app.</p>`) });
  });
  revalidatePath(`/app/messages/${threadId}`);
  return null;
});

export const setThreadClosed = action(CLASSWORK, z.object({ id: uuid, closed: z.boolean() }), async ({ id, closed }, ctx) => {
  const done = await db.update(threads).set({ closedAt: closed ? new Date() : null }).where(and(eq(threads.id, id), threadAccess(ctx))).returning({ id: threads.id });
  if (!done.length) throw new UserError("That conversation isn't available to you.");
  revalidatePath("/app/messages");
  return null;
});

export const exportThreads = action(CLASSWORK, z.undefined(), async (_, ctx) => {
  const rows = await listThreads(ctx);
  return toXlsx(
    "Messages",
    [
      { header: "Topic", value: (r: (typeof rows)[number]) => r.topic },
      { header: "Subject", value: (r) => r.subject, width: 36 },
      { header: "Student", value: (r) => r.student, width: 26 },
      { header: "Guardian", value: (r) => r.guardian, width: 26 },
      { header: "Teacher", value: (r) => r.teacher },
      { header: "Status", value: (r) => (r.closed ? "Closed" : "Open") },
    ],
    rows,
  );
});

export const createSlots = action(
  CLASSWORK,
  z.object({ staffId: uuid, on: isoDate, startTime: time, endTime: time, minutes: z.coerce.number().int().min(5, "At least 5 minutes").max(60, "At most 60 minutes") }),
  async ({ staffId, on, startTime, endTime, minutes }, ctx) => {
    await ownedIds(staff, ctx, [staffId]);
    if (staffId !== ctx.staffId && !ACADEMIC.includes(ctx.role)) throw new UserError("You can only create slots for yourself.");
    const total = minutesBetween(startTime, endTime);
    if (total < minutes) throw new UserError("The block has to be at least one slot long.");
    const starts = Array.from({ length: Math.floor(total / minutes) }, (_, i) => slotStart(on, startTime, i * minutes));
    const made = await db.insert(ptmSlots).values(starts.map((startsAt) => ({ schoolId: ctx.schoolId, staffId, startsAt, minutes }))).onConflictDoNothing().returning({ id: ptmSlots.id });
    revalidatePath("/app/messages/ptm");
    return { made: made.length, skipped: starts.length - made.length };
  },
);

async function loadSlot(ctx: Ctx, slotId: string) {
  const [slot] = await db.select().from(ptmSlots).where(and(eq(ptmSlots.id, slotId), eq(ptmSlots.schoolId, ctx.schoolId)));
  if (!slot) throw new UserError("That slot no longer exists.");
  if (slot.staffId !== ctx.staffId && ctx.role !== "office" && !ACADEMIC.includes(ctx.role)) throw new UserError("You can only change your own slots.");
  return slot;
}

export const bookSlot = action(PTM_ROLES, z.object({ slotId: uuid, studentId: uuid }), async ({ slotId, studentId }, ctx) => {
  const slot = await loadSlot(ctx, slotId);
  if (slot.studentId) throw new UserError("That slot is already booked.");
  await ownedIds(students, ctx, [studentId]);
  if (!(await canSeeStudent(ctx, studentId))) throw new UserError("You can only book for students in your own sections.");
  const [teacher] = await db.select({ name: staff.name }).from(staff).where(eq(staff.id, slot.staffId));
  const [student] = await db.select({ name: students.name }).from(students).where(eq(students.id, studentId));
  const people = await db
    .select({ email: guardians.email })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(studentGuardians.schoolId, ctx.schoolId), eq(studentGuardians.studentId, studentId)));
  const when = `${formatBs(dayOf(slot.startsAt))}, ${formatTime(timeOf(slot.startsAt))}`;
  await db.transaction(async (tx) => {
    const updated = await tx.update(ptmSlots).set({ studentId, bookedBy: ctx.userId }).where(and(eq(ptmSlots.id, slotId), eq(ptmSlots.schoolId, ctx.schoolId), isNull(ptmSlots.studentId))).returning({ id: ptmSlots.id });
    if (!updated.length) throw new UserError("That slot is already booked.");
    for (const to of new Set(people.flatMap((p) => (p.email ? [p.email] : [])))) {
      await enqueue(tx, "email", { to, subject: `Parent-teacher meeting for ${student.name}`, html: emailLayout("Meeting booked", `<p>${escapeHtml(teacher.name)} will meet you about ${escapeHtml(student.name)} on ${escapeHtml(when)}, for ${slot.minutes} minutes.</p>`) });
    }
  });
  revalidatePath("/app/messages/ptm");
  return null;
});

export const cancelBooking = action(PTM_ROLES, z.object({ slotId: uuid }), async ({ slotId }, ctx) => {
  await loadSlot(ctx, slotId);
  await db.update(ptmSlots).set({ studentId: null, bookedBy: null }).where(and(eq(ptmSlots.id, slotId), eq(ptmSlots.schoolId, ctx.schoolId)));
  revalidatePath("/app/messages/ptm");
  return null;
});

export const removeSlot = action(CLASSWORK, z.object({ slotId: uuid }), async ({ slotId }, ctx) => {
  const slot = await loadSlot(ctx, slotId);
  if (slot.studentId) throw new UserError("Cancel the booking before removing the slot.");
  await db.delete(ptmSlots).where(and(eq(ptmSlots.id, slotId), eq(ptmSlots.schoolId, ctx.schoolId)));
  revalidatePath("/app/messages/ptm");
  return null;
});
