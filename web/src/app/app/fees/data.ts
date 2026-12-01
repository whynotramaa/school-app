import "server-only";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { concessions, enrollments, feeHeads, feeStructures, grades, invoiceLines, invoices, payments, refunds, schoolProfile, sections, students, user } from "@/db/schema";
import { bsMonthEnd, bsMonthStart, todayBs, todayIso } from "@campus/core/bs";
import { METHOD_LABEL } from "@campus/core/fees";
import { LEADERS } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { listInvoices, loadDues, loadInvoice, loadReport, sum, type ReportKind } from "@/server/fees";
import { fileUrl } from "@/server/files";
import { isoParam, one, type Params } from "@/server/loader";
import { getGrades, getSections, getStreams } from "@/server/queries";

export async function loadFeesOverview(ctx: Ctx) {
  const now = todayBs();
  const [[billed], [collected], [owing], recent, [{ heads }]] = await Promise.all([
    db.select({ amount: sum(invoices.total) }).from(invoices).where(and(eq(invoices.schoolId, ctx.schoolId), eq(invoices.bsYear, ctx.year.bsYear), eq(invoices.bsMonth, now.month), ne(invoices.status, "void"))),
    db
      .select({ amount: sum(payments.amount) })
      .from(payments)
      .where(and(eq(payments.schoolId, ctx.schoolId), gte(payments.receivedOn, bsMonthStart(now.year, now.month)), lte(payments.receivedOn, bsMonthEnd(now.year, now.month)), sql`${payments.voidedAt} is null`)),
    db.select({ amount: sql<number>`coalesce(sum(${invoices.total} - ${invoices.paid}), 0)`.mapWith(Number) }).from(invoices).where(and(eq(invoices.schoolId, ctx.schoolId), ne(invoices.status, "void"))),
    db
      .select({ id: payments.id, receiptNo: payments.receiptNo, receivedOn: payments.receivedOn, student: students.name, method: payments.method, amount: payments.amount, voided: sql<boolean>`${payments.voidedAt} is not null` })
      .from(payments)
      .innerJoin(students, eq(payments.studentId, students.id))
      .where(eq(payments.schoolId, ctx.schoolId))
      .orderBy(desc(payments.receiptNo))
      .limit(10),
    db.select({ heads: sql<number>`count(*)`.mapWith(Number) }).from(feeHeads).where(eq(feeHeads.schoolId, ctx.schoolId)),
  ]);
  return {
    hasStructure: heads > 0,
    month: bsMonthStart(now.year, now.month),
    billed: billed.amount,
    collected: collected.amount,
    owing: owing.amount,
    recent: recent.map((r) => ({ ...r, method: METHOD_LABEL[r.method] })),
  };
}

export async function loadDuesList(ctx: Ctx) {
  return { rows: await loadDues(ctx) };
}

export async function loadInvoices(ctx: Ctx, q: Params) {
  const raw = one(q.month) ?? String(todayBs().month);
  const month = raw === "all" ? 0 : Math.min(12, Math.max(1, Number(raw) || todayBs().month));
  const [rows, gradeRows] = await Promise.all([listInvoices(ctx, month || null), getGrades(ctx.schoolId)]);
  return { rows, month, today: todayIso(), bsYear: ctx.year.bsYear, currentMonth: todayBs().month, grades: gradeRows.map((g) => ({ value: g.id, label: g.name })) };
}

export async function loadInvoiceDetail(ctx: Ctx, id: string) {
  const data = await loadInvoice(ctx, id);
  if (!data) notFound();
  const { invoice, lines, payments: paid, refunds: refundRows } = data;
  return {
    today: todayIso(),
    student: { id: invoice.studentId, name: data.student, admissionNo: data.admissionNo },
    invoice: { id: invoice.id, number: invoice.number, bsMonth: invoice.bsMonth, bsYear: invoice.bsYear, issuedOn: invoice.issuedOn, dueOn: invoice.dueOn, total: invoice.total, paid: invoice.paid, status: invoice.status, voidReason: invoice.voidReason },
    lines: lines.map((l) => ({ id: l.id, label: l.label, amount: l.amount, discount: l.discount })),
    payments: paid.map(({ payment: p, receivedBy }) => ({ id: p.id, receiptNo: p.receiptNo, amount: p.amount, method: p.method, reference: p.reference, receivedOn: p.receivedOn, receivedBy, voided: !!p.voidedAt, voidReason: p.voidReason })),
    refunds: refundRows,
  };
}

export async function loadRefunds(ctx: Ctx) {
  const requester = alias(user, "requester");
  const rows = await db
    .select({ id: refunds.id, amount: refunds.amount, reason: refunds.reason, status: refunds.status, createdAt: refunds.createdAt, receiptNo: payments.receiptNo, invoiceId: invoices.id, student: students.name, requestedBy: requester.name })
    .from(refunds)
    .innerJoin(payments, eq(refunds.paymentId, payments.id))
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .innerJoin(students, eq(payments.studentId, students.id))
    .leftJoin(requester, eq(refunds.requestedBy, requester.id))
    .where(eq(refunds.schoolId, ctx.schoolId))
    .orderBy(desc(refunds.createdAt));
  return { rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString().slice(0, 10) })), canDecide: LEADERS.includes(ctx.role) };
}

const KINDS: ReportKind[] = ["daybook", "methods", "heads", "dues", "scholarship"];

export async function loadFeeReport(ctx: Ctx, q: Params) {
  const now = todayBs();
  const kind = KINDS.find((k) => k === q.r) ?? "daybook";
  const from = isoParam(q.from) ?? bsMonthStart(now.year, now.month);
  const to = isoParam(q.to) ?? (todayIso() < bsMonthEnd(now.year, now.month) ? todayIso() : bsMonthEnd(now.year, now.month));
  return { kind, from, to, report: await loadReport(ctx, kind, from, to) };
}

export async function loadStructure(ctx: Ctx) {
  const [heads, structures, gradeRows, streams, sectionRows, concessionRows, roster] = await Promise.all([
    db.select().from(feeHeads).where(eq(feeHeads.schoolId, ctx.schoolId)).orderBy(asc(feeHeads.createdAt)),
    db.select().from(feeStructures).where(and(eq(feeStructures.schoolId, ctx.schoolId), eq(feeStructures.yearId, ctx.year.id))),
    getGrades(ctx.schoolId),
    getStreams(ctx.schoolId),
    getSections(ctx.schoolId),
    db
      .select({ id: concessions.id, student: students.name, studentId: students.id, headId: concessions.headId, kind: concessions.kind, value: concessions.value, reason: concessions.reason, isScholarship: concessions.isScholarship })
      .from(concessions)
      .innerJoin(students, eq(concessions.studentId, students.id))
      .where(and(eq(concessions.schoolId, ctx.schoolId), eq(concessions.yearId, ctx.year.id)))
      .orderBy(asc(students.name)),
    db
      .select({ id: students.id, name: students.name, admissionNo: students.admissionNo, sectionId: enrollments.sectionId })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active")))
      .orderBy(asc(students.name)),
  ]);
  const sectionLabel = new Map(sectionRows.map((s) => [s.id, s.label]));
  return {
    structure: {
      heads: heads.map((h) => ({ id: h.id, name: h.name, cadence: h.cadence })),
      grades: gradeRows.map((g) => ({ id: g.id, name: g.name, plusTwo: g.levelKind === "plus_two" })),
      streams: streams.map((s) => ({ id: s.id, name: s.name })),
      cells: structures.map((s) => ({ gradeId: s.gradeId, streamId: s.streamId, headId: s.headId, amount: s.amount, months: s.months ?? [] })),
    },
    concessions: {
      heads: heads.map((h) => ({ value: h.id, label: h.name })),
      rows: concessionRows,
      students: roster.map((r) => ({ value: r.id, label: `${r.name} · ${sectionLabel.get(r.sectionId) ?? r.admissionNo}` })),
    },
  };
}

export async function loadReceipt(ctx: Ctx, id: string) {
  const [row] = await db
    .select({ payment: payments, invoice: invoices, student: students, receivedBy: user.name })
    .from(payments)
    .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
    .innerJoin(students, eq(payments.studentId, students.id))
    .leftJoin(user, eq(payments.receivedBy, user.id))
    .where(and(eq(payments.id, id), eq(payments.schoolId, ctx.schoolId)));
  if (!row) notFound();
  const { payment, invoice, student } = row;
  const [lines, earlier, [profile], [placement]] = await Promise.all([
    db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, invoice.id)),
    db.select({ amount: payments.amount }).from(payments).where(and(eq(payments.invoiceId, invoice.id), lte(payments.receiptNo, payment.receiptNo))),
    db.select().from(schoolProfile).where(eq(schoolProfile.schoolId, ctx.schoolId)),
    db
      .select({ label: sections.name, grade: grades.name })
      .from(enrollments)
      .innerJoin(sections, eq(enrollments.sectionId, sections.id))
      .innerJoin(grades, eq(sections.gradeId, grades.id))
      .where(and(eq(enrollments.studentId, student.id), eq(enrollments.yearId, invoice.yearId))),
  ]);
  return {
    school: { name: ctx.school.name, address: profile?.address ?? null, phone: profile?.phone ?? null, email: profile?.email ?? null, panNo: profile?.panNo ?? null, logoUrl: await fileUrl(profile?.logoKey) },
    payment: { receiptNo: payment.receiptNo, receivedOn: payment.receivedOn, amount: payment.amount, method: payment.method, reference: payment.reference, voided: !!payment.voidedAt, voidReason: payment.voidReason },
    invoice: { id: invoice.id, number: invoice.number, bsMonth: invoice.bsMonth, bsYear: invoice.bsYear, total: invoice.total },
    student: { name: student.name, admissionNo: student.admissionNo, className: placement ? `${placement.grade} ${placement.label}` : null },
    lines: lines.map((l) => ({ id: l.id, label: l.label, amount: l.amount, discount: l.discount })),
    balance: Math.max(0, invoice.total - earlier.reduce((t, p) => t + p.amount, 0)),
    receivedBy: row.receivedBy,
  };
}
