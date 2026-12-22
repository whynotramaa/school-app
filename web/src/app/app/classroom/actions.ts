"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { classMessages, classPosts, classVotes, staff } from "@/db/schema";
import { ACADEMIC, CLASSROOM, CLASSWORK } from "@campus/core/roles";
import { optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { chatTarget, classAccess, loadChat } from "@/server/classroom";
import { saveUpload } from "@/server/uploads";

async function authorName(ctx: { staffId: string | null; user: { name: string; email: string } }) {
  if (ctx.staffId) {
    const [row] = await db.select({ name: staff.name }).from(staff).where(eq(staff.id, ctx.staffId));
    if (row) return row.name;
  }
  return ctx.user.name || ctx.user.email;
}

export const post = action(
  CLASSWORK,
  z.object({
    sectionId: uuid,
    subjectId: optionalUuid,
    kind: z.enum(["update", "material", "question", "poll"]),
    body: requiredText("Write something for the class").max(4000, "Keep it under 4000 characters"),
    options: z.array(z.string().trim().min(1).max(120)).max(6, "Use up to 6 options").default([]),
    files: z.array(z.instanceof(File)).max(5, "Attach up to 5 files").default([]),
  }),
  async ({ files, options, ...values }, ctx) => {
    const access = await classAccess(ctx, values.sectionId);
    if (!access.staff) throw new UserError("Only teachers can post to the class.");
    if (values.subjectId && !ACADEMIC.includes(ctx.role) && !access.subjects.some((s) => s.value === values.subjectId)) throw new UserError("Pick a subject you teach in this class.");
    if (values.kind === "poll" && options.length < 2) throw new UserError("Add at least two poll options.");
    const attachments = await Promise.all(files.filter((f) => f.size > 0).map(async (f) => ({ key: await saveUpload(ctx, f, "classroom"), name: f.name })));
    await db.insert(classPosts).values({ ...values, options: values.kind === "poll" ? options : [], attachments, schoolId: ctx.schoolId, yearId: ctx.year.id, authorId: ctx.userId, authorName: await authorName(ctx) });
    return null;
  },
);

export const removePost = action(CLASSWORK, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [row] = await db.select().from(classPosts).where(and(eq(classPosts.id, id), eq(classPosts.schoolId, ctx.schoolId)));
  if (!row) return null;
  if (row.authorId !== ctx.userId && !ACADEMIC.includes(ctx.role)) throw new UserError("You can only remove your own posts.");
  await db.delete(classPosts).where(eq(classPosts.id, id));
  return null;
});

export const vote = action(CLASSROOM, z.object({ postId: uuid, choice: z.number().int().min(0).max(5) }), async ({ postId, choice }, ctx) => {
  const [row] = await db.select().from(classPosts).where(and(eq(classPosts.id, postId), eq(classPosts.schoolId, ctx.schoolId)));
  if (!row || row.kind !== "poll") throw new UserError("That poll no longer exists.");
  await classAccess(ctx, row.sectionId);
  if (choice >= row.options.length) throw new UserError("Pick one of the options.");
  const mine = and(eq(classVotes.postId, postId), eq(classVotes.userId, ctx.userId));
  if (row.multi) {
    const removed = await db.delete(classVotes).where(and(mine, eq(classVotes.choice, choice))).returning({ id: classVotes.id });
    if (!removed.length) await db.insert(classVotes).values({ schoolId: ctx.schoolId, postId, userId: ctx.userId, choice }).onConflictDoNothing();
  } else {
    await db.transaction(async (tx) => {
      await tx.delete(classVotes).where(mine);
      await tx.insert(classVotes).values({ schoolId: ctx.schoolId, postId, userId: ctx.userId, choice });
    });
  }
  return null;
});

export const send = action(
  CLASSROOM,
  z.object({
    sectionId: uuid,
    subjectId: optionalUuid,
    body: z.string().trim().max(2000, "Keep it under 2000 characters").default(""),
    files: z.array(z.instanceof(File)).max(4, "Send up to 4 files at once").default([]),
  }),
  async ({ sectionId, subjectId, body, files }, ctx) => {
    const { access, canPost } = await chatTarget(ctx, sectionId, subjectId);
    if (!canPost) throw new UserError("Only this subject's teacher can post here.");
    const real = files.filter((f) => f.size > 0);
    if (!body && !real.length) throw new UserError("Write a message or attach a file.");
    const [name, attachments] = await Promise.all([authorName(ctx), Promise.all(real.map(async (f) => ({ key: await saveUpload(ctx, f, "classroom"), name: f.name, type: f.type })))]);
    const [row] = await db.insert(classMessages).values({ schoolId: ctx.schoolId, sectionId, subjectId, userId: ctx.userId, authorName: name, fromStaff: access.staff, body, attachments }).returning({ id: classMessages.id });
    return { id: row.id };
  },
);

export const chatPoll = action(
  CLASSROOM,
  z.object({
    sectionId: uuid,
    subjectId: optionalUuid,
    body: requiredText("Ask a question").max(300, "Keep the question short"),
    options: z.array(z.string().trim().min(1).max(120)).min(2, "Add at least two options").max(6, "Use up to 6 options"),
    multi: z.boolean().default(false),
  }),
  async ({ sectionId, subjectId, body, options, multi }, ctx) => {
    const { access, canPost } = await chatTarget(ctx, sectionId, subjectId);
    if (!canPost) throw new UserError("Only this subject's teacher can post here.");
    const name = await authorName(ctx);
    await db.transaction(async (tx) => {
      const [poll] = await tx.insert(classPosts).values({ schoolId: ctx.schoolId, yearId: ctx.year.id, sectionId, authorId: ctx.userId, authorName: name, kind: "poll", body, options, multi, inChat: true }).returning({ id: classPosts.id });
      await tx.insert(classMessages).values({ schoolId: ctx.schoolId, sectionId, subjectId, userId: ctx.userId, authorName: name, fromStaff: access.staff, body, postId: poll.id });
    });
    return null;
  },
);

export const refreshChat = action(CLASSROOM, z.object({ sectionId: uuid, channel: z.string().default("class") }), async ({ sectionId, channel }, ctx) => loadChat(ctx, sectionId, channel));
