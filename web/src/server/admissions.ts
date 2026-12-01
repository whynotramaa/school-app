import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { admissionCycles, applications, grades, streams } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { STAGE_LABEL, type Stage } from "@campus/core/admissions";
import { optionalDate, optionalText, optionalUuid, requiredText } from "@campus/core/zod";
import { nextNumber } from "@/server/counters";
import { enqueue } from "@/server/jobs";

export async function listCycles(schoolId: string) {
  const [cycles, counts] = await Promise.all([
    db.select().from(admissionCycles).where(eq(admissionCycles.schoolId, schoolId)).orderBy(desc(admissionCycles.opensOn)),
    db
      .select({ cycleId: applications.cycleId, stage: applications.stage, count: sql<number>`count(*)::int` })
      .from(applications)
      .where(eq(applications.schoolId, schoolId))
      .groupBy(applications.cycleId, applications.stage),
  ]);
  return cycles.map((c) => {
    const stages: Partial<Record<Stage, number>> = {};
    for (const row of counts) if (row.cycleId === c.id) stages[row.stage] = row.count;
    return { ...c, stages };
  });
}

export async function getCycle(schoolId: string, id: string) {
  const [cycle] = await db.select().from(admissionCycles).where(and(eq(admissionCycles.id, id), eq(admissionCycles.schoolId, schoolId)));
  return cycle;
}

export function listApplications(schoolId: string, cycleId: string) {
  return db
    .select({
      id: applications.id,
      number: applications.number,
      stage: applications.stage,
      studentName: applications.studentName,
      gender: applications.gender,
      gradeId: applications.gradeId,
      gradeName: grades.name,
      streamId: applications.streamId,
      streamName: streams.name,
      guardianName: applications.guardianName,
      guardianPhone: applications.guardianPhone,
      guardianEmail: applications.guardianEmail,
      testOn: applications.testOn,
      testScore: applications.testScore,
      scholarship: applications.scholarship,
      studentId: applications.studentId,
    })
    .from(applications)
    .leftJoin(grades, eq(applications.gradeId, grades.id))
    .leftJoin(streams, eq(applications.streamId, streams.id))
    .where(and(eq(applications.schoolId, schoolId), eq(applications.cycleId, cycleId)))
    .orderBy(asc(applications.number));
}

export const formatTest = (value: Date | null) =>
  value ? value.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" }) : "";

type Notifiable = { guardianEmail: string | null; studentName: string; number: number; testOn: Date | null };

const STAGE_COPY: Partial<Record<Stage, (a: Notifiable, school: string) => { title: string; body: string }>> = {
  applied: (a, school) => ({
    title: "We received your application",
    body: `${escapeHtml(school)} has received the application for ${escapeHtml(a.studentName)}. Your application number is <strong>${a.number}</strong>. The office will contact you about the next step.`,
  }),
  test_scheduled: (a, school) => ({
    title: "Entrance test scheduled",
    body: `${escapeHtml(a.studentName)} is invited to the ${escapeHtml(school)} entrance test${a.testOn ? ` on <strong>${escapeHtml(formatTest(a.testOn))}</strong>` : ""}. Application number ${a.number}.`,
  }),
  result: (a, school) => ({
    title: "Entrance test result is ready",
    body: `The entrance test result for ${escapeHtml(a.studentName)} has been recorded at ${escapeHtml(school)}. The office will contact you about the offer.`,
  }),
  offer: (a, school) => ({
    title: "Offer of admission",
    body: `${escapeHtml(school)} is pleased to offer ${escapeHtml(a.studentName)} a place. Please contact the office to confirm and complete admission. Application number ${a.number}.`,
  }),
  admitted: (a, school) => ({
    title: "Admission confirmed",
    body: `${escapeHtml(a.studentName)} is now admitted to ${escapeHtml(school)}. Welcome.`,
  }),
  declined: (a, school) => ({
    title: "Update on your application",
    body: `${escapeHtml(school)} is unable to offer ${escapeHtml(a.studentName)} a place at this time. Application number ${a.number}.`,
  }),
};

export async function notifyStage(tx: Tx, school: string, stage: Stage, app: Notifiable & { id: string }) {
  const copy = STAGE_COPY[stage]?.(app, school);
  if (!app.guardianEmail || !copy) return;
  await enqueue(tx, "email", { to: app.guardianEmail, subject: `${school}: ${STAGE_LABEL[stage]}`, html: emailLayout(copy.title, copy.body) }, { dedupeKey: `application:${app.id}:${stage}:${app.testOn?.getTime() ?? 0}` });
}

export type NewApplication = {
  cycleId: string;
  studentName: string;
  dob: string | null;
  gender: "female" | "male" | "other" | null;
  gradeId: string | null;
  streamId: string | null;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  previousSchool: string | null;
  address: string | null;
};

export async function insertApplication(tx: Tx, schoolId: string, school: string, values: NewApplication, stage: "enquiry" | "applied") {
  const number = await nextNumber(tx, schoolId, "application");
  const [row] = await tx.insert(applications).values({ ...values, schoolId, number, stage }).returning({ id: applications.id });
  await notifyStage(tx, school, stage, { ...values, id: row.id, number, testOn: null });
  return { id: row.id, number };
}

export async function isDuplicate(schoolId: string, cycleId: string, studentName: string, phone: string) {
  const [row] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.schoolId, schoolId), eq(applications.cycleId, cycleId), eq(applications.guardianPhone, phone), sql`lower(${applications.studentName}) = ${studentName.toLowerCase()}`))
    .limit(1);
  return !!row;
}


export const applicationFields = {
  studentName: requiredText("Enter the student's name"),
  dob: optionalDate,
  gender: z.enum(["female", "male", "other"]).nullable().optional().or(z.literal("").transform(() => null)).transform((v) => v ?? null),
  gradeId: optionalUuid,
  streamId: optionalUuid,
  guardianName: requiredText("Enter the guardian's name"),
  guardianPhone: z.string().trim().regex(/^[+\d\s-]{7,16}$/, "Enter a valid phone number"),
  guardianEmail: z.preprocess((v) => v || null, z.email("Enter a valid email").nullable()),
  previousSchool: optionalText,
  address: optionalText,
};
