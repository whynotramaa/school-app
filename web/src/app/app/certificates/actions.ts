"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { certificates, students } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { KINDS, serialLabel } from "@campus/core/certificates";
import { RECORDS } from "@campus/core/roles";
import { optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { marksheetSnapshot, prefillFields } from "@/server/certificates";
import { nextNumber } from "@/server/counters";
import { toXlsx } from "@/server/excel";
import { nptDay } from "@/server/front-office";

const kind = z.enum(["character", "transfer", "bonafide", "marksheet"]);

export const prefillCertificate = action(RECORDS, z.object({ studentId: uuid, kind, examId: optionalUuid }), ({ studentId, kind, examId }, ctx) =>
  prefillFields(ctx, studentId, kind, examId),
);

export const issueCertificate = action(
  RECORDS,
  z.object({ studentId: uuid, kind, examId: optionalUuid, fields: z.record(z.string(), z.string()) }),
  async ({ studentId, kind, examId, fields }, ctx) => {
    const [student] = await db.select({ id: students.id }).from(students).where(and(eq(students.id, studentId), eq(students.schoolId, ctx.schoolId)));
    if (!student) throw new UserError("That student no longer exists.");
    const body: Record<string, string> = {};
    for (const spec of KINDS[kind].fields) body[spec.key] = (fields[spec.key] ?? "").trim();
    if (!body.studentName) throw new UserError("Enter the student's name.");
    if (kind === "bonafide" && !body.purpose) throw new UserError("Enter the purpose of the letter.");
    if (kind === "marksheet") {
      if (!examId) throw new UserError("Choose an exam.");
      Object.assign(body, await marksheetSnapshot(ctx, studentId, examId));
    }
    const id = await db.transaction(async (tx) => {
      const serial = await nextNumber(tx, ctx.schoolId, `certificate:${kind}`);
      const [row] = await tx.insert(certificates).values({ schoolId: ctx.schoolId, kind, studentId, serial, body, issuedBy: ctx.userId }).returning({ id: certificates.id });
      await audit(tx, ctx, "certificate", row.id, "issue", null, { kind, serial, studentId });
      return row.id;
    });
    revalidatePath("/app/certificates");
    return { id };
  },
);

export const revokeCertificate = action(RECORDS, z.object({ id: uuid, reason: requiredText("Enter the reason for revoking") }), async ({ id, reason }, ctx) => {
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(certificates).where(and(eq(certificates.id, id), eq(certificates.schoolId, ctx.schoolId)));
    if (!before) throw new UserError("That certificate no longer exists.");
    if (before.revokedAt) throw new UserError("It is already revoked.");
    const revokedAt = new Date();
    await tx.update(certificates).set({ revokedAt }).where(eq(certificates.id, id));
    await audit(tx, ctx, "certificate", id, "revoke", { revokedAt: null }, { revokedAt, reason });
  });
  revalidatePath("/app/certificates");
  return null;
});

export const exportCertificates = action(RECORDS, z.object({}).optional(), async (_, ctx) => {
  const rows = await db
    .select({ cert: certificates, student: students.name, admissionNo: students.admissionNo })
    .from(certificates)
    .innerJoin(students, eq(certificates.studentId, students.id))
    .where(eq(certificates.schoolId, ctx.schoolId))
    .orderBy(desc(certificates.createdAt));
  return toXlsx(
    "Certificates",
    [
      { header: "Serial", value: (r) => serialLabel(r.cert.kind, r.cert.serial) },
      { header: "Kind", value: (r) => KINDS[r.cert.kind].label },
      { header: "Student", value: (r) => r.student },
      { header: "Admission no.", value: (r) => r.admissionNo },
      { header: "Issued (BS)", value: (r) => formatBs(nptDay(r.cert.createdAt)) },
      { header: "Status", value: (r) => (r.cert.revokedAt ? "Revoked" : "Valid") },
    ],
    rows,
  );
});
