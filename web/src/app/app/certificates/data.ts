import "server-only";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { certificates, schoolProfile, students } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { serialLabel, type MarksheetRow } from "@campus/core/certificates";
import { publishedExams, verifyUrl } from "@/server/certificates";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { nptDay, pickableStudents } from "@/server/front-office";
import { one, type Params } from "@/server/loader";
import { getSections } from "@/server/queries";
import { listStudents } from "@/server/students";

async function letterhead(ctx: Ctx) {
  const [profile] = await db.select().from(schoolProfile).where(eq(schoolProfile.schoolId, ctx.schoolId));
  const [logoUrl, signatureUrl] = await Promise.all([fileUrl(profile?.logoKey ?? ctx.school.logo), fileUrl(profile?.principalSignatureKey)]);
  return {
    name: ctx.school.name,
    address: profile?.address ?? null,
    contact: [profile?.phone, profile?.email, profile?.panNo && `PAN ${profile.panNo}`, profile?.establishedBs && `Estd. BS ${profile.establishedBs}`].filter(Boolean).join(" · "),
    brandColor: ctx.school.brandColor,
    logoUrl,
    signatureUrl,
  };
}

export async function loadRegister(ctx: Ctx) {
  const rows = await db
    .select({ cert: certificates, student: students.name, admissionNo: students.admissionNo })
    .from(certificates)
    .innerJoin(students, eq(certificates.studentId, students.id))
    .where(eq(certificates.schoolId, ctx.schoolId))
    .orderBy(desc(certificates.createdAt));
  return { rows: rows.map((r) => ({ id: r.cert.id, kind: r.cert.kind, serial: serialLabel(r.cert.kind, r.cert.serial), student: r.student, admissionNo: r.admissionNo, issued: formatBs(nptDay(r.cert.createdAt)), revoked: !!r.cert.revokedAt })) };
}

export async function loadIssue(ctx: Ctx) {
  const [pickable, exams] = await Promise.all([pickableStudents(ctx), publishedExams(ctx)]);
  return { students: pickable, exams: exams.map((e) => ({ value: e.id, label: e.name })) };
}

export async function loadIdCards(ctx: Ctx, q: Params) {
  const sectionId = one(q.section) ?? "all";
  const [sections, list, school] = await Promise.all([getSections(ctx.schoolId), listStudents(ctx.schoolId, ctx.year.id), letterhead(ctx)]);
  const picked = list.filter((s) => s.status === "active" && s.sectionId && (sectionId === "all" || s.sectionId === sectionId));
  const [health, photos] = await Promise.all([
    picked.length ? db.select({ id: students.id, bloodGroup: students.bloodGroup }).from(students).where(inArray(students.id, picked.map((p) => p.id))) : [],
    Promise.all(picked.map((p) => fileUrl(p.photoKey))),
  ]);
  const blood = new Map(health.map((h) => [h.id, h.bloodGroup]));
  return {
    sectionId,
    options: [{ value: "all", label: "All sections" }, ...sections.map((s) => ({ value: s.id, label: s.label }))],
    school,
    cards: picked.map((p, i) => ({ id: p.id, name: p.name, section: p.section, rollNo: p.rollNo, admissionNo: p.admissionNo, phone: p.phone, bloodGroup: blood.get(p.id) ?? null, photoUrl: photos[i] })),
  };
}

export async function loadCertificate(ctx: Ctx, id: string) {
  const [cert] = await db.select().from(certificates).where(and(eq(certificates.id, id), eq(certificates.schoolId, ctx.schoolId)));
  if (!cert) notFound();
  return {
    id: cert.id,
    kind: cert.kind,
    serial: serialLabel(cert.kind, cert.serial),
    body: cert.body,
    issued: nptDay(cert.createdAt),
    revoked: !!cert.revokedAt,
    subjects: (cert.kind === "marksheet" ? JSON.parse(cert.body.subjects || "[]") : []) as MarksheetRow[],
    link: verifyUrl(cert.token),
    school: await letterhead(ctx),
  };
}
