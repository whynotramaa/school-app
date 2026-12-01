import "server-only";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { albums } from "@/db/schema";
import { LEADERS } from "@campus/core/roles";
import { audienceOptions } from "@/server/audience";
import { consentDetail, listConsentForms } from "@/server/consent";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { listNotices, noticeDetail, PUBLISHERS } from "@/server/notices";

export async function loadNotices(ctx: Ctx) {
  const canPublish = PUBLISHERS.includes(ctx.role);
  const [rows, options] = await Promise.all([listNotices(ctx), canPublish ? audienceOptions(ctx.schoolId) : null]);
  return { rows, options, canPublish, canEmergency: LEADERS.includes(ctx.role) };
}

export async function loadNotice(ctx: Ctx, id: string) {
  const notice = await noticeDetail(ctx, id);
  if (!notice) notFound();
  return { notice, canManage: PUBLISHERS.includes(ctx.role) };
}

export async function loadConsentForms(ctx: Ctx) {
  const [rows, options] = await Promise.all([listConsentForms(ctx.schoolId), audienceOptions(ctx.schoolId)]);
  return { rows, options };
}

export async function loadConsentForm(ctx: Ctx, id: string) {
  const detail = await consentDetail(ctx.schoolId, id);
  if (!detail) notFound();
  return detail;
}

export async function loadGallery(ctx: Ctx) {
  const rows = await db.select().from(albums).where(eq(albums.schoolId, ctx.schoolId)).orderBy(desc(albums.heldOn), asc(albums.title));
  return {
    rows: await Promise.all(rows.map(async (a) => ({ id: a.id, title: a.title, heldOn: a.heldOn, count: a.photos.length, cover: await fileUrl(a.photos[0]?.key) }))),
    canManage: PUBLISHERS.includes(ctx.role),
  };
}

export async function loadAlbum(ctx: Ctx, id: string) {
  const [album] = await db.select().from(albums).where(and(eq(albums.id, id), eq(albums.schoolId, ctx.schoolId)));
  if (!album) notFound();
  const photos = await Promise.all(album.photos.map(async (p) => ({ key: p.key, name: p.name, url: (await fileUrl(p.key))! })));
  return { album: { id: album.id, title: album.title, heldOn: album.heldOn }, photos, canManage: PUBLISHERS.includes(ctx.role) };
}
