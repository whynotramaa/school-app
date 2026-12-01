"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { diaryNotes, homework, reads, sections, subjects } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { ACADEMIC, CLASSWORK } from "@campus/core/roles";
import { isoDate, optionalText, optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { toXlsx } from "@/server/excel";
import { assertCanPost, assertClassTeacher, notifyGuardians, sectionGuardians } from "@/server/homework";
import { ownedIds } from "@/server/scoped";
import { saveUpload } from "@/server/uploads";
import { listHomework } from "@/server/homework-list";

const save = z.object({
  id: optionalUuid,
  sectionId: uuid,
  subjectId: uuid,
  title: requiredText("Add a title"),
  body: optionalText,
  dueOn: isoDate,
  keep: z.array(z.string()).default([]),
  files: z.array(z.instanceof(File)).max(5, "Attach up to 5 files").default([]),
});

export const saveHomework = action(CLASSWORK, save, async ({ id, keep, files, ...values }, ctx) => {
  await ownedIds(sections, ctx, [values.sectionId]);
  await ownedIds(subjects, ctx, [values.subjectId]);
  await assertCanPost(ctx, values.sectionId, values.subjectId);

  let existing: { key: string; name: string }[] = [];
  if (id) {
    const [row] = await db.select().from(homework).where(and(eq(homework.id, id), eq(homework.schoolId, ctx.schoolId)));
    if (!row) throw new UserError("That homework no longer exists.");
    if (row.staffId !== ctx.staffId && !ACADEMIC.includes(ctx.role)) throw new UserError("You can only change your own homework.");
    existing = row.attachments.filter((a) => keep.includes(a.key));
  }
  const added = await Promise.all(files.filter((f) => f.size > 0).map(async (f) => ({ key: await saveUpload(ctx, f, "homework"), name: f.name })));
  const attachments = [...existing, ...added];

  if (id) {
    await db.update(homework).set({ ...values, attachments }).where(and(eq(homework.id, id), eq(homework.schoolId, ctx.schoolId)));
  } else {
    const people = await sectionGuardians(ctx, [values.sectionId]);
    const [subject] = await db.select({ name: subjects.name }).from(subjects).where(eq(subjects.id, values.subjectId));
    await db.transaction(async (tx) => {
      await tx.insert(homework).values({ ...values, attachments, schoolId: ctx.schoolId, staffId: ctx.staffId });
      await notifyGuardians(tx, people, `New ${subject.name} homework: ${values.title}`, values.title, `${subject.name} homework, due ${formatBs(values.dueOn)}.${values.body ? `\n\n${values.body}` : ""}`);
    });
  }
  revalidatePath("/app/homework");
  return null;
});

export const removeHomework = action(CLASSWORK, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [row] = await db.select({ staffId: homework.staffId }).from(homework).where(and(eq(homework.id, id), eq(homework.schoolId, ctx.schoolId)));
  if (!row) return null;
  if (row.staffId !== ctx.staffId && !ACADEMIC.includes(ctx.role)) throw new UserError("You can only remove your own homework.");
  await db.transaction(async (tx) => {
    await tx.delete(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, "homework"), eq(reads.entityId, id)));
    await tx.delete(homework).where(and(eq(homework.id, id), eq(homework.schoolId, ctx.schoolId)));
  });
  revalidatePath("/app/homework");
  return null;
});

export const postDiary = action(CLASSWORK, z.object({ sectionId: uuid, on: isoDate, body: requiredText("Write the note") }), async ({ sectionId, on, body }, ctx) => {
  await ownedIds(sections, ctx, [sectionId]);
  await assertClassTeacher(ctx, sectionId);
  const people = await sectionGuardians(ctx, [sectionId]);
  await db.transaction(async (tx) => {
    await tx.insert(diaryNotes).values({ schoolId: ctx.schoolId, sectionId, staffId: ctx.staffId, on, body });
    await notifyGuardians(tx, people, `Class diary, ${formatBs(on)}`, "Class diary", `${formatBs(on)}\n\n${body}`);
  });
  revalidatePath("/app/homework/diary");
  return null;
});

export const removeDiary = action(CLASSWORK, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [row] = await db.select({ sectionId: diaryNotes.sectionId }).from(diaryNotes).where(and(eq(diaryNotes.id, id), eq(diaryNotes.schoolId, ctx.schoolId)));
  if (!row) return null;
  await assertClassTeacher(ctx, row.sectionId);
  await db.transaction(async (tx) => {
    await tx.delete(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, "diary"), inArray(reads.entityId, [id])));
    await tx.delete(diaryNotes).where(and(eq(diaryNotes.id, id), eq(diaryNotes.schoolId, ctx.schoolId)));
  });
  revalidatePath("/app/homework/diary");
  return null;
});

export const exportHomework = action(CLASSWORK, z.undefined(), async (_, ctx) => {
  const rows = await listHomework(ctx);
  return toXlsx(
    "Homework",
    [
      { header: "Due", value: (r: (typeof rows)[number]) => formatBs(r.dueOn) },
      { header: "Section", value: (r) => r.section },
      { header: "Subject", value: (r) => r.subject },
      { header: "Title", value: (r) => r.title, width: 36 },
      { header: "Attachments", value: (r) => r.attachments.length },
      { header: "Read", value: (r) => r.readCount },
      { header: "Guardians", value: (r) => r.guardianCount },
    ],
    rows,
  );
});
