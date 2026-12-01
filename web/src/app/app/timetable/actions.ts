"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { periods, rooms, sections, staff, subjects, substitutions, timetableSlots, grades } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { formatBs, weekday as weekdayOf } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import { formatTime } from "@campus/core/time";
import { isoDate, optionalText, optionalUuid, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { enqueue } from "@/server/jobs";
import { ownedIds } from "@/server/scoped";

export const saveSlot = action(
  ACADEMIC,
  z.object({
    id: optionalUuid,
    sectionId: uuid,
    weekday: z.coerce.number().int().min(0).max(6),
    periodId: uuid,
    subjectId: uuid,
    staffId: optionalUuid,
    roomId: optionalUuid,
    electiveGroup: optionalText,
  }),
  async ({ id, ...slot }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    await ownedIds(sections, ctx, [slot.sectionId]);
    await ownedIds(periods, ctx, [slot.periodId]);
    await ownedIds(subjects, ctx, [slot.subjectId]);
    await ownedIds(staff, ctx, slot.staffId ? [slot.staffId] : []);
    await ownedIds(rooms, ctx, slot.roomId ? [slot.roomId] : []);

    const sameTime = and(
      eq(timetableSlots.schoolId, ctx.schoolId),
      eq(timetableSlots.yearId, ctx.year.id),
      eq(timetableSlots.weekday, slot.weekday),
      eq(timetableSlots.periodId, slot.periodId),
      id ? ne(timetableSlots.id, id) : undefined,
    );
    const clashes = await db
      .select({ staffId: timetableSlots.staffId, roomId: timetableSlots.roomId, sectionId: timetableSlots.sectionId, electiveGroup: timetableSlots.electiveGroup, section: sections.name, grade: grades.name })
      .from(timetableSlots)
      .innerJoin(sections, eq(timetableSlots.sectionId, sections.id))
      .innerJoin(grades, eq(sections.gradeId, grades.id))
      .where(and(sameTime, or(slot.staffId ? eq(timetableSlots.staffId, slot.staffId) : undefined, slot.roomId ? eq(timetableSlots.roomId, slot.roomId) : undefined, eq(timetableSlots.sectionId, slot.sectionId))));

    for (const c of clashes) {
      const where = `${c.grade} ${c.section}`;
      if (slot.staffId && c.staffId === slot.staffId) throw new UserError(`That teacher already has ${where} in this period.`);
      if (slot.roomId && c.roomId === slot.roomId) throw new UserError(`That room is already used by ${where} in this period.`);
      if (c.sectionId === slot.sectionId && !(slot.electiveGroup && c.electiveGroup === slot.electiveGroup)) {
        throw new UserError("This period already has a subject. Give both the same elective group to run them together.");
      }
    }

    const values = { ...slot, schoolId: ctx.schoolId, yearId: ctx.year.id };
    if (id) await db.update(timetableSlots).set(values).where(and(eq(timetableSlots.id, id), eq(timetableSlots.schoolId, ctx.schoolId)));
    else await db.insert(timetableSlots).values(values);
    revalidatePath("/app/timetable");
    return null;
  },
);

export const removeSlot = action(ACADEMIC, z.object({ id: uuid }), async ({ id }, ctx) => {
  await db.delete(timetableSlots).where(and(eq(timetableSlots.id, id), eq(timetableSlots.schoolId, ctx.schoolId)));
  revalidatePath("/app/timetable");
  return null;
});

export const assignSubstitute = action(
  ACADEMIC,
  z.object({ slotId: uuid, on: isoDate, staffId: uuid, reason: optionalText }),
  async ({ slotId, on, staffId, reason }, ctx) => {
    const [slot] = await db
      .select({ id: timetableSlots.id, weekday: timetableSlots.weekday, periodId: timetableSlots.periodId, staffId: timetableSlots.staffId, period: periods.name, startsAt: periods.startsAt, subject: subjects.name, section: sections.name, grade: grades.name })
      .from(timetableSlots)
      .innerJoin(periods, eq(timetableSlots.periodId, periods.id))
      .innerJoin(subjects, eq(timetableSlots.subjectId, subjects.id))
      .innerJoin(sections, eq(timetableSlots.sectionId, sections.id))
      .innerJoin(grades, eq(sections.gradeId, grades.id))
      .where(and(eq(timetableSlots.id, slotId), eq(timetableSlots.schoolId, ctx.schoolId)));
    if (!slot) throw new UserError("That period no longer exists.");
    if (slot.weekday !== weekdayOf(on)) throw new UserError("That period doesn't run on the chosen day.");
    if (slot.staffId === staffId) throw new UserError("Pick someone other than the regular teacher.");

    const [busy] = await db
      .select({ id: timetableSlots.id })
      .from(timetableSlots)
      .where(and(eq(timetableSlots.schoolId, ctx.schoolId), eq(timetableSlots.staffId, staffId), eq(timetableSlots.weekday, slot.weekday), eq(timetableSlots.periodId, slot.periodId)))
      .limit(1);
    if (busy) throw new UserError("That teacher has their own class in this period.");

    const [sub] = await db
      .select({ name: staff.name, email: staff.email })
      .from(staff)
      .where(and(eq(staff.id, staffId), eq(staff.schoolId, ctx.schoolId)));
    if (!sub) throw new UserError("Choose a staff member from this school.");

    await db.transaction(async (tx) => {
      await tx
        .insert(substitutions)
        .values({ schoolId: ctx.schoolId, slotId, on, staffId, reason })
        .onConflictDoUpdate({ target: [substitutions.slotId, substitutions.on], set: { staffId, reason } });
      if (sub.email) {
        await enqueue(tx, "email", {
          to: sub.email,
          subject: `Cover ${slot.grade} ${slot.section} on ${formatBs(on)}`,
          html: emailLayout(
            "You're covering a class",
            `<p>${escapeHtml(slot.subject)} with ${escapeHtml(`${slot.grade} ${slot.section}`)}, ${escapeHtml(slot.period)} at ${formatTime(slot.startsAt)} on ${formatBs(on)}.</p>${reason ? `<p>${escapeHtml(reason)}</p>` : ""}`,
          ),
        }, { dedupeKey: `substitute:${slotId}:${on}:${staffId}` });
      }
    });
    revalidatePath("/app/timetable/substitutions");
    return null;
  },
);

export const removeSubstitution = action(ACADEMIC, z.object({ id: uuid }), async ({ id }, ctx) => {
  await db.delete(substitutions).where(and(eq(substitutions.id, id), eq(substitutions.schoolId, ctx.schoolId)));
  revalidatePath("/app/timetable/substitutions");
  return null;
});
