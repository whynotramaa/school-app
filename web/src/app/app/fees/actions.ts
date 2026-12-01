"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { concessions, feeHeads, feeStructures, grades, guardians, invoiceLines, invoices, payments, refunds, streams, studentGuardians, students } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import { MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { emailLayout, escapeHtml } from "@/lib/email";
import { FINANCE, LEADERS } from "@campus/core/roles";
import { isoDate, optionalInt, optionalText, optionalUuid, requiredText, rupeesToPaisa, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { nextNumber } from "@/server/counters";
import { toXlsx } from "@/server/excel";
import { generateInvoices, listInvoices, loadDues, loadReport, syncInvoice } from "@/server/fees";
import { enqueue } from "@/server/jobs";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";

const touch = () => revalidatePath("/app/fees", "layout");
const month = z.coerce.number().int().min(1).max(12);

export const generateMonth = action(FINANCE, z.object({ bsMonth: month, dueOn: isoDate }), async ({ bsMonth, dueOn }, ctx) => {
  if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
  const result = await generateInvoices(ctx, bsMonth, dueOn);
  touch();
  return result;
});

export const voidInvoice = action(FINANCE, z.object({ id: uuid, reason: requiredText("Say why you are voiding it") }), async ({ id, reason }, ctx) => {
  await db.transaction(async (tx) => {
    const [invoice] = await tx.select().from(invoices).where(and(eq(invoices.id, id), eq(invoices.schoolId, ctx.schoolId))).for("update");
    if (!invoice) throw new UserError("That invoice no longer exists.");
    if (invoice.status === "void") throw new UserError("That invoice is already void.");
    if (invoice.paid > 0) throw new UserError("Void or refund its payments first.");
    await tx.update(invoices).set({ status: "void", voidReason: reason }).where(eq(invoices.id, id));
    await audit(tx, ctx, "invoice", id, "void", { status: invoice.status }, { status: "void", reason });
  });
  touch();
  return null;
});

export const recordPayment = action(
  FINANCE,
  z.object({
    invoiceId: uuid,
    amount: rupeesToPaisa,
    method: z.enum(["cash", "cheque", "bank"]),
    reference: optionalText,
    receivedOn: isoDate,
  }),
  async ({ invoiceId, amount, method, reference, receivedOn }, ctx) => {
    if (amount <= 0) throw new UserError("Enter an amount above zero.");
    if (method !== "cash" && !reference) throw new UserError("Add the cheque or transaction number as the reference.");
    const result = await db.transaction(async (tx) => {
      const [invoice] = await tx.select().from(invoices).where(and(eq(invoices.id, invoiceId), eq(invoices.schoolId, ctx.schoolId))).for("update");
      if (!invoice) throw new UserError("That invoice no longer exists.");
      if (invoice.status === "void") throw new UserError("That invoice is void.");
      if (amount > invoice.total - invoice.paid) throw new UserError(`The balance is ${formatPaisa(invoice.total - invoice.paid)}. Enter that or less.`);
      const receiptNo = await nextNumber(tx, ctx.schoolId, "receipt");
      const [payment] = await tx
        .insert(payments)
        .values({ schoolId: ctx.schoolId, invoiceId, studentId: invoice.studentId, receiptNo, amount, method, reference, receivedOn, receivedBy: ctx.userId })
        .returning({ id: payments.id });
      const synced = await syncInvoice(tx, invoiceId);
      await audit(tx, ctx, "payment", payment.id, "create", null, { invoiceId, receiptNo, amount, method, reference, receivedOn, invoicePaid: synced.paid });
      return { id: payment.id };
    });
    touch();
    return result;
  },
);

export const voidPayment = action(FINANCE, z.object({ id: uuid, reason: requiredText("Say why you are voiding it") }), async ({ id, reason }, ctx) => {
  await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(and(eq(payments.id, id), eq(payments.schoolId, ctx.schoolId))).for("update");
    if (!payment) throw new UserError("That payment no longer exists.");
    if (payment.voidedAt) throw new UserError("That payment is already void.");
    const [approved] = await tx.select({ id: refunds.id }).from(refunds).where(and(eq(refunds.paymentId, id), eq(refunds.status, "approved"))).limit(1);
    if (approved) throw new UserError("This payment has an approved refund and can't be voided.");
    await tx.update(payments).set({ voidedAt: new Date(), voidReason: reason }).where(eq(payments.id, id));
    await tx.update(refunds).set({ status: "rejected" }).where(and(eq(refunds.paymentId, id), eq(refunds.status, "waiting")));
    const synced = await syncInvoice(tx, payment.invoiceId);
    await audit(tx, ctx, "payment", id, "void", { amount: payment.amount, receiptNo: payment.receiptNo }, { reason, invoicePaid: synced.paid });
  });
  touch();
  return null;
});

export const saveHead = action(FINANCE, z.object({ id: optionalUuid, name: requiredText("Enter a name"), cadence: z.enum(["one_time", "monthly", "term", "annual"]) }), async ({ id, ...values }, ctx) => {
  await saveScoped(feeHeads, ctx, id ?? undefined, values);
  touch();
  return null;
});

export const removeHead = action(FINANCE, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [line] = await db.select({ id: invoiceLines.id }).from(invoiceLines).where(and(eq(invoiceLines.headId, id), eq(invoiceLines.schoolId, ctx.schoolId))).limit(1);
  const [concession] = await db.select({ id: concessions.id }).from(concessions).where(and(eq(concessions.headId, id), eq(concessions.schoolId, ctx.schoolId))).limit(1);
  if (line || concession) throw new UserError("This head is used on invoices or concessions, so it can't be removed.");
  await removeScoped(feeHeads, ctx, id);
  touch();
  return null;
});

export const saveStructure = action(
  FINANCE,
  z.object({
    cells: z.array(z.object({ gradeId: uuid, streamId: optionalUuid, headId: uuid, amount: z.number().int().min(0) })),
    months: z.record(z.string(), z.array(z.number().int().min(1).max(12))),
  }),
  async ({ cells, months }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    const rows = cells.filter((c) => c.amount > 0);
    await Promise.all([
      ownedIds(grades, ctx, rows.map((c) => c.gradeId)),
      ownedIds(feeHeads, ctx, rows.map((c) => c.headId)),
      ownedIds(streams, ctx, rows.map((c) => c.streamId ?? "")),
    ]);
    await db.transaction(async (tx) => {
      const [before] = await tx.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(feeStructures).where(and(eq(feeStructures.schoolId, ctx.schoolId), eq(feeStructures.yearId, ctx.year.id)));
      await tx.delete(feeStructures).where(and(eq(feeStructures.schoolId, ctx.schoolId), eq(feeStructures.yearId, ctx.year.id)));
      if (rows.length) {
        await tx.insert(feeStructures).values(rows.map((c) => ({ schoolId: ctx.schoolId, yearId: ctx.year.id, gradeId: c.gradeId, streamId: c.streamId, headId: c.headId, amount: c.amount, months: months[c.headId] ?? [] })));
      }
      await audit(tx, ctx, "fee_structure", ctx.year.id, "save", { cells: before.n }, { cells: rows.length, total: rows.reduce((t, c) => t + c.amount, 0) });
    });
    touch();
    return { saved: rows.length };
  },
);

export const addConcession = action(
  FINANCE,
  z.object({
    studentId: uuid,
    headId: optionalUuid,
    kind: z.enum(["percent", "amount"]),
    value: z.coerce.number({ message: "Enter a number" }).positive("Enter a value above zero"),
    reason: requiredText("Add a reason"),
    isScholarship: z.preprocess((v) => v === "on" || v === true, z.boolean()),
  }),
  async ({ value, ...input }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    if (input.kind === "percent" && value > 100) throw new UserError("A percentage can't be above 100.");
    await ownedIds(students, ctx, [input.studentId]);
    await ownedIds(feeHeads, ctx, input.headId ? [input.headId] : []);
    const stored = input.kind === "percent" ? Math.round(value) : Math.round(value * 100);
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(concessions).values({ ...input, value: stored, schoolId: ctx.schoolId, yearId: ctx.year.id }).returning({ id: concessions.id });
      await audit(tx, ctx, "concession", row.id, "create", null, { ...input, value: stored });
    });
    touch();
    revalidatePath(`/app/students/${input.studentId}`);
    return null;
  },
);

export const removeConcession = action(FINANCE, z.object({ id: uuid }), async ({ id }, ctx) => {
  await db.transaction(async (tx) => {
    const [row] = await tx.delete(concessions).where(and(eq(concessions.id, id), eq(concessions.schoolId, ctx.schoolId))).returning();
    if (!row) throw new UserError("That concession no longer exists.");
    await audit(tx, ctx, "concession", id, "remove", row, null);
  });
  touch();
  return null;
});

export const requestRefund = action(
  FINANCE,
  z.object({ paymentId: optionalUuid, receiptNo: optionalInt, amount: rupeesToPaisa, reason: requiredText("Say why this is being refunded") }),
  async ({ paymentId, receiptNo, amount, reason }, ctx) => {
    if (amount <= 0) throw new UserError("Enter an amount above zero.");
    if (!paymentId && !receiptNo) throw new UserError("Enter the receipt number.");
    const id = await db.transaction(async (tx) => {
      const [payment] = await tx
        .select()
        .from(payments)
        .where(and(eq(payments.schoolId, ctx.schoolId), paymentId ? eq(payments.id, paymentId) : eq(payments.receiptNo, receiptNo!)))
        .for("update");
      if (!payment) throw new UserError("No receipt with that number.");
      if (payment.voidedAt) throw new UserError("That payment is void.");
      const [{ taken }] = await tx
        .select({ taken: sql<number>`coalesce(sum(${refunds.amount}), 0)`.mapWith(Number) })
        .from(refunds)
        .where(and(eq(refunds.paymentId, payment.id), ne(refunds.status, "rejected")));
      if (amount > payment.amount - taken) throw new UserError(`At most ${formatPaisa(payment.amount - taken)} can still be refunded on this receipt.`);
      const [row] = await tx.insert(refunds).values({ schoolId: ctx.schoolId, paymentId: payment.id, amount, reason, requestedBy: ctx.userId }).returning({ id: refunds.id });
      await audit(tx, ctx, "refund", row.id, "request", null, { paymentId: payment.id, receiptNo: payment.receiptNo, amount, reason });
      return row.id;
    });
    touch();
    return { id };
  },
);

export const decideRefund = action(LEADERS, z.object({ id: uuid, approve: z.boolean() }), async ({ id, approve }, ctx) => {
  await db.transaction(async (tx) => {
    const [refund] = await tx.select().from(refunds).where(and(eq(refunds.id, id), eq(refunds.schoolId, ctx.schoolId))).for("update");
    if (!refund) throw new UserError("That refund no longer exists.");
    if (refund.status !== "waiting") throw new UserError("That refund was already decided.");
    const [payment] = await tx.select().from(payments).where(eq(payments.id, refund.paymentId)).for("update");
    if (approve && payment.voidedAt) throw new UserError("The payment was voided, so there is nothing to refund.");
    const status = approve ? "approved" : "rejected";
    await tx.update(refunds).set({ status, decidedBy: ctx.userId }).where(eq(refunds.id, id));
    await syncInvoice(tx, payment.invoiceId);
    await audit(tx, ctx, "refund", id, status, { status: "waiting" }, { status, amount: refund.amount });
  });
  touch();
  return null;
});

export const sendReminders = action(FINANCE, z.object({ studentIds: z.array(uuid).min(1, "Select at least one student") }), async ({ studentIds }, ctx) => {
  const dues = (await loadDues(ctx)).filter((d) => studentIds.includes(d.studentId));
  if (!dues.length) return { queued: 0, noEmail: 0 };
  const contacts = await db
    .select({ studentId: studentGuardians.studentId, guardianId: guardians.id, name: guardians.name, email: guardians.email })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(studentGuardians.schoolId, ctx.schoolId), inArray(studentGuardians.studentId, dues.map((d) => d.studentId))));
  const today = todayIso();
  let queued = 0;
  let noEmail = 0;
  await db.transaction(async (tx) => {
    for (const due of dues) {
      const emails = contacts.filter((c) => c.studentId === due.studentId && c.email);
      if (!emails.length) noEmail++;
      for (const c of emails) {
        const body = `<p>Dear ${escapeHtml(c.name)},</p><p>${escapeHtml(due.student)} has ${escapeHtml(formatPaisa(due.outstanding))} in fees outstanding at ${escapeHtml(ctx.school.name)}.</p><p>Please pay at the school accounts counter, or contact the office if you have already paid.</p>`;
        await enqueue(tx, "email", { to: c.email!, subject: `Fee reminder for ${due.student}`, html: emailLayout("Fee reminder", body) }, { dedupeKey: `fee-reminder:${due.studentId}:${c.guardianId}:${today}` });
        queued++;
      }
      await audit(tx, ctx, "student", due.studentId, "fee_reminder", null, { outstanding: due.outstanding });
    }
  });
  return { queued, noEmail };
});

export const exportInvoices = action(FINANCE, z.object({ month: z.coerce.number().int().min(0).max(12) }), async ({ month: m }, ctx) => {
  const rows = await listInvoices(ctx, m || null);
  return toXlsx(
    "Invoices",
    [
      { header: "Invoice no.", value: (r) => r.number },
      { header: "Student", value: (r) => r.student, width: 28 },
      { header: "Admission no.", value: (r) => r.admissionNo },
      { header: "Section", value: (r) => r.section },
      { header: "Month", value: (r) => MONTH_OPTIONS[r.bsMonth - 1].label },
      { header: "Due on (AD)", value: (r) => r.dueOn },
      { header: "Total", value: (r) => r.total / 100 },
      { header: "Paid", value: (r) => r.paid / 100 },
      { header: "Balance", value: (r) => (r.total - r.paid) / 100 },
      { header: "Status", value: (r) => r.status },
    ],
    rows,
  );
});

export const exportReport = action(
  FINANCE,
  z.object({ kind: z.enum(["daybook", "methods", "heads", "dues", "scholarship"]), from: isoDate, to: isoDate }),
  async ({ kind, from, to }, ctx) => {
    const report = await loadReport(ctx, kind, from, to);
    return toXlsx(
      report.title,
      report.columns.map((c) => ({ header: c.header, width: 20, value: (r: (typeof report.rows)[number]) => (c.money && typeof r[c.key] === "number" ? (r[c.key] as number) / 100 : r[c.key]) })),
      report.rows,
    );
  },
);
