"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { albums, announcements, consentForms, consentResponses, grades, levels, reads, routes, sections, students, type Audience } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { LEADERS } from "@campus/core/roles";
import { checkbox, ids, isoDate, optionalDate, optionalText, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import type { Ctx } from "@/server/context";
import { resolveAudience } from "@/server/audience";
import { consentDetail } from "@/server/consent";
import { toXlsx } from "@/server/excel";
import { createNotice, listNotices, nepalTime, noticeReach, PUBLISHERS, queueEmails, READ_ENTITY } from "@/server/notices";
import { ownedIds } from "@/server/scoped";
import { saveUpload } from "@/server/uploads";

const audience = z.union([
  z.object({ kind: z.literal("school") }),
  z.object({ kind: z.literal("staff") }),
  z.object({ kind: z.enum(["level", "grade", "section", "route"]), ids }),
]);

const OWNING = { level: levels, grade: grades, section: sections, route: routes } as const;

async function checkAudience(ctx: Ctx, value: Audience) {
  if (value.kind === "school" || value.kind === "staff") return;
  if (!value.ids.length) throw new UserError("Choose who this is for.");
  await ownedIds(OWNING[value.kind], ctx, value.ids);
}

const when = z.object({ when: z.enum(["now", "later"]), publishOn: optionalDate, publishTime: optionalText });

export const publishNotice = action(
  PUBLISHERS,
  z.object({ title: requiredText("Enter a title"), body: requiredText("Write the notice"), audience, needsAck: checkbox }).extend(when.shape),
  async ({ title, body, audience: target, needsAck, when: timing, publishOn, publishTime }, ctx) => {
    await checkAudience(ctx, target);
    let publishedAt = new Date();
    if (timing === "later") {
      if (!publishOn) throw new UserError("Pick the day to publish.");
      publishedAt = nepalTime(publishOn, publishTime || "08:00");
      if (publishedAt.getTime() <= Date.now()) throw new UserError("Pick a time in the future, or publish now.");
    }
    const created = await createNotice(ctx, { title, body, audience: target, emergency: false, needsAck, publishedAt });
    revalidatePath("/app/notices");
    return created;
  },
);

export const sendEmergency = action(
  LEADERS,
  z.object({ title: requiredText("Enter a headline"), body: requiredText("Write the message"), audience }),
  async ({ title, body, audience: target }, ctx) => {
    await checkAudience(ctx, target);
    const created = await createNotice(ctx, { title, body, audience: target, emergency: true, needsAck: true, publishedAt: new Date() });
    revalidatePath("/app/notices");
    return created;
  },
);

async function ownNotice(ctx: Ctx, id: string) {
  const [notice] = await db.select().from(announcements).where(and(eq(announcements.id, id), eq(announcements.schoolId, ctx.schoolId)));
  if (!notice || !(await noticeReach(ctx))(notice.audience)) throw new UserError("That notice no longer exists.");
  return notice;
}

export const remindUnopened = action(PUBLISHERS, z.object({ id: uuid }), async ({ id }, ctx) => {
  const notice = await ownNotice(ctx, id);
  const [resolved, opened] = await Promise.all([
    resolveAudience(ctx.schoolId, notice.audience),
    db.select({ userId: reads.userId }).from(reads).where(and(eq(reads.schoolId, ctx.schoolId), eq(reads.entity, READ_ENTITY), eq(reads.entityId, id))),
  ]);
  const seen = new Set(opened.map((r) => r.userId));
  const pending = resolved.recipients.filter((p) => !p.userId || !seen.has(p.userId));
  const hour = new Date().toISOString().slice(0, 13);
  const sent = await db.transaction((tx) =>
    queueEmails(tx, { key: `notice:${id}:remind:${hour}`, subject: `Reminder: ${notice.title}`, title: notice.title, body: notice.body, recipients: pending, runAt: new Date() }),
  );
  return { sent };
});

export const acknowledgeNotice = action(null, z.object({ id: uuid }), async ({ id }, ctx) => {
  await ownNotice(ctx, id);
  await db
    .insert(reads)
    .values({ schoolId: ctx.schoolId, entity: READ_ENTITY, entityId: id, userId: ctx.userId, acknowledged: true })
    .onConflictDoUpdate({ target: [reads.entity, reads.entityId, reads.userId], set: { acknowledged: true } });
  revalidatePath(`/app/notices/${id}`);
  return null;
});

export const checkIn = action(
  null,
  z.object({ id: uuid, response: z.enum(["safe", "picked_up"]), guardianId: z.uuid().optional() }),
  async ({ id, response, guardianId }, ctx) => {
    const notice = await ownNotice(ctx, id);
    if (!notice.emergency) throw new UserError("Check-in is only for emergency broadcasts.");
    let entity = `${READ_ENTITY}:${response}`;
    if (guardianId) {
      if (!PUBLISHERS.includes(ctx.role)) throw new UserError("Only the office can confirm for a guardian.");
      const resolved = await resolveAudience(ctx.schoolId, notice.audience);
      if (!resolved.guardians.some((g) => g.guardianId === guardianId)) throw new UserError("That guardian is not part of this broadcast.");
      entity = `${entity}:manual:${guardianId}`;
    }
    await db
      .insert(reads)
      .values({ schoolId: ctx.schoolId, entity, entityId: id, userId: ctx.userId, acknowledged: true })
      .onConflictDoUpdate({ target: [reads.entity, reads.entityId, reads.userId], set: { acknowledged: true } });
    revalidatePath(`/app/notices/${id}`);
    return null;
  },
);

export const exportNotices = action(null, z.undefined(), async (_, ctx) => {
  const rows = await listNotices(ctx);
  return toXlsx(
    "Circulars",
    [
      { header: "Title", value: (r: (typeof rows)[number]) => r.title, width: 36 },
      { header: "Audience", value: (r) => r.label, width: 24 },
      { header: "Published", value: (r) => formatBs(r.publishedAt.slice(0, 10)) },
      { header: "Emergency", value: (r) => (r.emergency ? "Yes" : "No") },
      { header: "Recipients", value: (r) => r.total },
      { header: "Opened", value: (r) => r.opened },
    ],
    rows,
  );
});

export const createConsent = action(
  PUBLISHERS,
  z.object({ title: requiredText("Enter a title"), body: requiredText("Describe the trip or event"), audience, closesOn: isoDate }),
  async ({ title, body, audience: target, closesOn }, ctx) => {
    await checkAudience(ctx, target);
    const resolved = await resolveAudience(ctx.schoolId, target);
    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(consentForms).values({ schoolId: ctx.schoolId, title, body, audience: target, closesOn }).returning({ id: consentForms.id });
      await queueEmails(tx, {
        key: `consent:${row.id}`,
        subject: `Consent needed: ${title}`,
        title,
        body: `${body}\n\nPlease reply by ${formatBs(closesOn)}. Your school office can record your answer.`,
        recipients: resolved.guardians,
        runAt: new Date(),
      });
      return row.id;
    });
    revalidatePath("/app/notices/consent");
    return { id };
  },
);

export const recordConsent = action(PUBLISHERS, z.object({ formId: uuid, studentId: uuid, agreed: z.enum(["yes", "no"]) }), async ({ formId, studentId, agreed }, ctx) => {
  await ownedIds(consentForms, ctx, [formId]);
  await ownedIds(students, ctx, [studentId]);
  await db
    .insert(consentResponses)
    .values({ schoolId: ctx.schoolId, formId, studentId, respondedBy: ctx.userId, agreed: agreed === "yes" })
    .onConflictDoUpdate({ target: [consentResponses.formId, consentResponses.studentId], set: { respondedBy: ctx.userId, agreed: agreed === "yes" } });
  revalidatePath(`/app/notices/consent/${formId}`);
  return null;
});

export const exportConsent = action(PUBLISHERS, z.object({ id: uuid }), async ({ id }, ctx) => {
  const detail = await consentDetail(ctx.schoolId, id);
  if (!detail) throw new UserError("That form no longer exists.");
  return toXlsx(
    "Consent",
    [
      { header: "Student", value: (r: (typeof detail.rows)[number]) => r.name, width: 28 },
      { header: "Admission no", value: (r) => r.admissionNo },
      { header: "Section", value: (r) => r.section },
      { header: "Answer", value: (r) => (r.answer === "none" ? "No reply" : r.answer === "yes" ? "Yes" : "No") },
      { header: "Recorded by", value: (r) => r.by, width: 24 },
    ],
    detail.rows,
  );
});

export const createAlbum = action(PUBLISHERS, z.object({ title: requiredText("Name the event"), heldOn: isoDate }), async (values, ctx) => {
  const [row] = await db.insert(albums).values({ ...values, schoolId: ctx.schoolId }).returning({ id: albums.id });
  revalidatePath("/app/notices/gallery");
  return { id: row.id };
});

export const removeAlbum = action(PUBLISHERS, z.object({ id: uuid }), async ({ id }, ctx) => {
  await db.delete(albums).where(and(eq(albums.id, id), eq(albums.schoolId, ctx.schoolId)));
  revalidatePath("/app/notices/gallery");
  return null;
});

export const uploadPhotos = action(PUBLISHERS, z.object({ albumId: uuid, photos: z.array(z.instanceof(File)).min(1, "Choose at least one photo") }), async ({ albumId, photos }, ctx) => {
  const [album] = await db.select().from(albums).where(and(eq(albums.id, albumId), eq(albums.schoolId, ctx.schoolId)));
  if (!album) throw new UserError("That album no longer exists.");
  if (photos.some((p) => !p.type.startsWith("image/"))) throw new UserError("Photos must be JPG, PNG or WebP images.");
  const added = await Promise.all(photos.map(async (photo) => ({ key: await saveUpload(ctx, photo, "gallery"), name: photo.name })));
  await db.update(albums).set({ photos: sql`${albums.photos} || ${JSON.stringify(added)}::jsonb` }).where(and(eq(albums.id, albumId), eq(albums.schoolId, ctx.schoolId)));
  revalidatePath(`/app/notices/gallery/${albumId}`);
  return { count: added.length };
});

export const removePhoto = action(PUBLISHERS, z.object({ albumId: uuid, key: requiredText() }), async ({ albumId, key }, ctx) => {
  const [album] = await db.select().from(albums).where(and(eq(albums.id, albumId), eq(albums.schoolId, ctx.schoolId)));
  if (!album) throw new UserError("That album no longer exists.");
  await db.update(albums).set({ photos: album.photos.filter((p) => p.key !== key) }).where(and(eq(albums.id, albumId), eq(albums.schoolId, ctx.schoolId)));
  revalidatePath(`/app/notices/gallery/${albumId}`);
  return null;
});
