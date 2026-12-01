import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { students } from "@/db/schema";
import { formatBs, todayIso } from "@campus/core/bs";
import type { Ctx } from "@/server/context";
import { loadGatePasses, loadInfirmary, loadVisitors, nptDay, nptTime, pickableStudents } from "@/server/front-office";
import { isoParam, type Params } from "@/server/loader";

export async function loadVisitorLog(ctx: Ctx, q: Params) {
  const date = isoParam(q.date) ?? todayIso();
  const rows = await loadVisitors(ctx.schoolId, date);
  return { date, rows: rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone, purpose: r.purpose, meeting: r.meeting, inAt: nptTime(r.inAt), outAt: r.outAt ? nptTime(r.outAt) : null })) };
}

export async function loadGatePassLog(ctx: Ctx) {
  const [rows, pickable] = await Promise.all([loadGatePasses(ctx), pickableStudents(ctx)]);
  return {
    students: pickable,
    rows: rows.map((r) => ({ id: r.id, student: r.student, admissionNo: r.admissionNo, reason: r.reason, pickedUpBy: r.pickedUpBy, issuer: r.issuer, date: formatBs(nptDay(r.createdAt)), time: nptTime(r.createdAt) })),
  };
}

export async function loadInfirmaryLog(ctx: Ctx) {
  const [rows, pickable, health] = await Promise.all([
    loadInfirmary(ctx.schoolId),
    pickableStudents(ctx),
    db.select({ id: students.id, bloodGroup: students.bloodGroup, allergies: students.allergies, medicalNotes: students.medicalNotes }).from(students).where(eq(students.schoolId, ctx.schoolId)),
  ]);
  return {
    students: pickable,
    health: Object.fromEntries(health.map((h) => [h.id, { bloodGroup: h.bloodGroup, allergies: h.allergies, medicalNotes: h.medicalNotes }])),
    rows: rows.map((r) => ({ id: r.id, student: r.student, admissionNo: r.admissionNo, complaint: r.complaint, action: r.action, sentHome: r.sentHome, date: formatBs(nptDay(r.createdAt)) })),
  };
}
