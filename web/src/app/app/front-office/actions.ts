"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { gatePasses, infirmaryVisits, pickupPersons, visitors } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { escapeHtml } from "@/lib/email";
import { RECORDS } from "@campus/core/roles";
import { checkbox, isoDate, optionalText, requiredText, uuid } from "@campus/core/zod";
import { action } from "@/server/action";
import { toXlsx } from "@/server/excel";
import { fileUrl } from "@/server/files";
import { loadGatePasses, loadInfirmary, loadVisitors, nptDay, nptTime, notifyGuardians, requirePickable } from "@/server/front-office";
import { normalizePhone } from "@/server/people";

export const checkInVisitor = action(
  RECORDS,
  z.object({ name: requiredText("Enter the visitor's name"), phone: optionalText, purpose: requiredText("Enter the purpose"), meeting: optionalText }),
  async ({ phone, ...values }, ctx) => {
    await db.insert(visitors).values({ ...values, phone: normalizePhone(phone), schoolId: ctx.schoolId });
    revalidatePath("/app/front-office");
    return null;
  },
);

export const checkOutVisitor = action(RECORDS, z.object({ id: uuid }), async ({ id }, ctx) => {
  await db.update(visitors).set({ outAt: new Date() }).where(and(eq(visitors.id, id), eq(visitors.schoolId, ctx.schoolId)));
  revalidatePath("/app/front-office");
  return null;
});

export const exportVisitors = action(RECORDS, z.object({ date: isoDate }), async ({ date }, ctx) => {
  const rows = await loadVisitors(ctx.schoolId, date);
  return toXlsx(
    "Visitors",
    [
      { header: "Date (BS)", value: () => formatBs(date) },
      { header: "Name", value: (r) => r.name },
      { header: "Phone", value: (r) => r.phone },
      { header: "Purpose", value: (r) => r.purpose },
      { header: "Person met", value: (r) => r.meeting },
      { header: "In", value: (r) => nptTime(r.inAt) },
      { header: "Out", value: (r) => (r.outAt ? nptTime(r.outAt) : "") },
    ],
    rows,
  );
});

export const listPickups = action([...RECORDS, "teacher"], z.object({ studentId: uuid }), async ({ studentId }, ctx) => {
  await requirePickable(ctx, studentId);
  const rows = await db
    .select()
    .from(pickupPersons)
    .where(and(eq(pickupPersons.studentId, studentId), eq(pickupPersons.schoolId, ctx.schoolId)))
    .orderBy(asc(pickupPersons.name));
  return Promise.all(rows.map(async (r) => ({ id: r.id, name: r.name, relation: r.relation, phone: r.phone, photoUrl: await fileUrl(r.photoKey) })));
});

export const issueGatePass = action(
  [...RECORDS, "teacher"],
  z.object({ studentId: uuid, reason: requiredText("Enter the reason"), pickedUpBy: requiredText("Choose or type who is picking up") }),
  async ({ studentId, reason, pickedUpBy }, ctx) => {
    const student = await requirePickable(ctx, studentId);
    await db.transaction(async (tx) => {
      await tx.insert(gatePasses).values({ schoolId: ctx.schoolId, studentId, reason, pickedUpBy, issuedBy: ctx.userId });
      await notifyGuardians(
        tx,
        ctx,
        studentId,
        `Early leave for ${student.name}`,
        `${student.name} is leaving early`,
        `${escapeHtml(student.name)} has a gate pass at ${nptTime(new Date())} today. Reason: ${escapeHtml(reason)}. Picked up by ${escapeHtml(pickedUpBy)}.`,
      );
    });
    revalidatePath("/app/front-office/gate-passes");
    return null;
  },
);

export const exportGatePasses = action([...RECORDS, "teacher"], z.object({}).optional(), async (_, ctx) => {
  const rows = await loadGatePasses(ctx);
  return toXlsx(
    "Gate passes",
    [
      { header: "Date (BS)", value: (r) => formatBs(nptDay(r.createdAt)) },
      { header: "Time", value: (r) => nptTime(r.createdAt) },
      { header: "Student", value: (r) => r.student },
      { header: "Admission no.", value: (r) => r.admissionNo },
      { header: "Reason", value: (r) => r.reason },
      { header: "Picked up by", value: (r) => r.pickedUpBy },
      { header: "Issued by", value: (r) => r.issuer },
    ],
    rows,
  );
});

export const logInfirmaryVisit = action(
  RECORDS,
  z.object({ studentId: uuid, complaint: requiredText("Enter the complaint"), action: requiredText("Enter the action taken"), sentHome: checkbox }),
  async ({ studentId, complaint, action: taken, sentHome }, ctx) => {
    const student = await requirePickable(ctx, studentId);
    await db.transaction(async (tx) => {
      await tx.insert(infirmaryVisits).values({ schoolId: ctx.schoolId, studentId, complaint, action: taken, sentHome, recordedBy: ctx.userId });
      await notifyGuardians(
        tx,
        ctx,
        studentId,
        `${student.name} visited the infirmary`,
        `${student.name} visited the infirmary`,
        `Complaint: ${escapeHtml(complaint)}. Action taken: ${escapeHtml(taken)}. ${sentHome ? "Your child is being sent home." : "Your child returned to class."}`,
      );
    });
    revalidatePath("/app/front-office/infirmary");
    return null;
  },
);

export const exportInfirmary = action(RECORDS, z.object({}).optional(), async (_, ctx) => {
  const rows = await loadInfirmary(ctx.schoolId);
  return toXlsx(
    "Infirmary",
    [
      { header: "Date (BS)", value: (r) => formatBs(nptDay(r.createdAt)) },
      { header: "Student", value: (r) => r.student },
      { header: "Admission no.", value: (r) => r.admissionNo },
      { header: "Complaint", value: (r) => r.complaint },
      { header: "Action taken", value: (r) => r.action },
      { header: "Sent home", value: (r) => (r.sentHome ? "Yes" : "No") },
    ],
    rows,
  );
});

