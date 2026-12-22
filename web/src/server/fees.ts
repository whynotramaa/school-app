import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, ne, sql, type SQLWrapper } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { db, type Tx } from "@/db";
import {
  concessions, enrollments, feeHeads, feeStructures, grades, guardians, invoiceLines, invoices, payments, refunds,
  routes, sections, stops, studentGuardians, students, transportAssignments, user,
} from "@/db/schema";
import { formatBs, todayIso } from "@campus/core/bs";
import { METHOD_LABEL } from "@campus/core/fees";
import type { Ctx } from "@/server/context";
import { audit } from "@/server/audit";
import { reserveNumbers } from "@/server/counters";

export const sum = (column: SQLWrapper) => sql<number>`coalesce(sum(${column}), 0)`.mapWith(Number);

export async function syncInvoice(tx: Tx, invoiceId: string) {
  const [invoice] = await tx.select().from(invoices).where(eq(invoices.id, invoiceId)).for("update");
  const [{ received }] = await tx
    .select({ received: sum(payments.amount) })
    .from(payments)
    .where(and(eq(payments.invoiceId, invoiceId), sql`${payments.voidedAt} is null`));
  const [{ refunded }] = await tx
    .select({ refunded: sum(refunds.amount) })
    .from(refunds)
    .innerJoin(payments, eq(refunds.paymentId, payments.id))
    .where(and(eq(payments.invoiceId, invoiceId), eq(refunds.status, "approved"), sql`${payments.voidedAt} is null`));
  const paid = Math.max(0, received - refunded);
  const status = invoice.status === "void" ? "void" : paid >= invoice.total ? "paid" : paid > 0 ? "partial" : "due";
  await tx.update(invoices).set({ paid, status }).where(eq(invoices.id, invoiceId));
  return { paid, status, total: invoice.total };
}

type Line = { headId: string | null; label: string; amount: number; discount: number };

function applyConcessions(lines: Line[], list: { headId: string | null; kind: "percent" | "amount"; value: number }[]) {
  for (const c of list) {
    if (c.kind === "percent") {
      for (const l of lines) {
        if (c.headId && c.headId !== l.headId) continue;
        l.discount = Math.min(l.amount, l.discount + Math.floor((l.amount * c.value) / 100));
      }
      continue;
    }
    let left = c.value;
    for (const l of lines) {
      if (c.headId && c.headId !== l.headId) continue;
      const take = Math.min(left, l.amount - l.discount);
      l.discount += take;
      left -= take;
    }
  }
}

function chunks<T>(rows: T[], size: number) {
  return Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, (i + 1) * size));
}

export async function generateInvoices(ctx: Ctx, bsMonth: number, dueOn: string) {
  const bsYear = ctx.year.bsYear;
  const [enrolled, existing, structures, assignments, stopRows, routeRows, concessionRows] = await Promise.all([
    db
      .select({ studentId: enrollments.studentId, streamId: enrollments.streamId, gradeId: sections.gradeId })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .innerJoin(sections, eq(enrollments.sectionId, sections.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active"))),
    db.select({ studentId: invoices.studentId }).from(invoices).where(and(eq(invoices.schoolId, ctx.schoolId), eq(invoices.bsYear, bsYear), eq(invoices.bsMonth, bsMonth))),
    db
      .select({ gradeId: feeStructures.gradeId, streamId: feeStructures.streamId, headId: feeStructures.headId, amount: feeStructures.amount, months: feeStructures.months, name: feeHeads.name, cadence: feeHeads.cadence })
      .from(feeStructures)
      .innerJoin(feeHeads, eq(feeStructures.headId, feeHeads.id))
      .where(and(eq(feeStructures.schoolId, ctx.schoolId), eq(feeStructures.yearId, ctx.year.id))),
    db.select().from(transportAssignments).where(and(eq(transportAssignments.schoolId, ctx.schoolId), eq(transportAssignments.yearId, ctx.year.id))),
    db.select({ id: stops.id, routeId: stops.routeId }).from(stops).where(eq(stops.schoolId, ctx.schoolId)),
    db.select().from(routes).where(eq(routes.schoolId, ctx.schoolId)),
    db.select().from(concessions).where(and(eq(concessions.schoolId, ctx.schoolId), eq(concessions.yearId, ctx.year.id))),
  ]);

  const done = new Set(existing.map((e) => e.studentId));
  const stopRoute = new Map(stopRows.map((s) => [s.id, s.routeId]));
  const routeById = new Map(routeRows.map((r) => [r.id, r]));
  const transport = new Map<string, { name: string; fee: number }>();
  for (const a of assignments) {
    const routeId = (a.pickupStopId && stopRoute.get(a.pickupStopId)) || (a.dropStopId && stopRoute.get(a.dropStopId));
    const route = routeId ? routeById.get(routeId) : undefined;
    if (route && route.monthlyFee > 0) transport.set(a.studentId, { name: route.name, fee: route.monthlyFee });
  }

  const drafts: { studentId: string; lines: Line[] }[] = [];
  for (const e of enrolled) {
    if (done.has(e.studentId)) continue;
    const picked = new Map<string, (typeof structures)[number]>();
    for (const s of structures) {
      if (s.gradeId !== e.gradeId) continue;
      if (s.streamId && s.streamId !== e.streamId) continue;
      if (s.cadence !== "monthly" && !s.months?.includes(bsMonth)) continue;
      const current = picked.get(s.headId);
      if (!current || (s.streamId && !current.streamId)) picked.set(s.headId, s);
    }
    const lines: Line[] = [...picked.values()].map((s) => ({ headId: s.headId, label: s.name, amount: s.amount, discount: 0 })).filter((l) => l.amount > 0);
    const bus = transport.get(e.studentId);
    if (bus) lines.push({ headId: null, label: `Transport, ${bus.name}`, amount: bus.fee, discount: 0 });
    applyConcessions(lines, concessionRows.filter((c) => c.studentId === e.studentId));
    if (lines.reduce((t, l) => t + l.amount - l.discount, 0) > 0) drafts.push({ studentId: e.studentId, lines });
  }

  if (drafts.length) {
    await db.transaction(async (tx) => {
      const first = await reserveNumbers(tx, ctx.schoolId, "invoice", drafts.length);
      const issuedOn = todayIso();
      const headers = drafts.map((d, i) => ({
        id: uuidv7(),
        schoolId: ctx.schoolId,
        yearId: ctx.year.id,
        studentId: d.studentId,
        number: first + i,
        bsYear,
        bsMonth,
        issuedOn,
        dueOn,
        total: d.lines.reduce((t, l) => t + l.amount - l.discount, 0),
        lines: d.lines,
      }));
      for (const part of chunks(headers, 500)) await tx.insert(invoices).values(part.map(({ lines: _lines, ...row }) => row));
      const lineRows = headers.flatMap((h) => h.lines.map((l) => ({ schoolId: ctx.schoolId, invoiceId: h.id, headId: l.headId, label: l.label, amount: l.amount, discount: l.discount })));
      for (const part of chunks(lineRows, 1000)) await tx.insert(invoiceLines).values(part);
      await audit(tx, ctx, "invoice_batch", `${bsYear}-${bsMonth}`, "generate", null, { bsYear, bsMonth, dueOn, created: drafts.length, firstNumber: first });
    });
  }
  return { created: drafts.length, skipped: enrolled.length - drafts.length };
}

export async function listInvoices(ctx: Ctx, bsMonth: number | null) {
  const rows = await db
    .select({
      id: invoices.id,
      number: invoices.number,
      studentId: invoices.studentId,
      student: students.name,
      admissionNo: students.admissionNo,
      gradeId: sections.gradeId,
      section: sql<string | null>`${grades.name} || ' ' || ${sections.name}`,
      bsMonth: invoices.bsMonth,
      bsYear: invoices.bsYear,
      dueOn: invoices.dueOn,
      total: invoices.total,
      paid: invoices.paid,
      status: invoices.status,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.studentId, students.id))
    .leftJoin(enrollments, and(eq(enrollments.studentId, students.id), eq(enrollments.yearId, ctx.year.id)))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(grades, eq(sections.gradeId, grades.id))
    .where(and(eq(invoices.schoolId, ctx.schoolId), eq(invoices.yearId, ctx.year.id), bsMonth ? eq(invoices.bsMonth, bsMonth) : undefined))
    .orderBy(desc(invoices.number));
  return rows;
}

export async function loadInvoice(ctx: Ctx, id: string) {
  const [invoice] = await db
    .select({ invoice: invoices, student: students.name, admissionNo: students.admissionNo })
    .from(invoices)
    .innerJoin(students, eq(invoices.studentId, students.id))
    .where(and(eq(invoices.id, id), eq(invoices.schoolId, ctx.schoolId)));
  if (!invoice) return null;
  const [lines, paymentRows, refundRows] = await Promise.all([
    db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, id)).orderBy(asc(invoiceLines.label)),
    db
      .select({ payment: payments, receivedBy: user.name })
      .from(payments)
      .leftJoin(user, eq(payments.receivedBy, user.id))
      .where(and(eq(payments.invoiceId, id), eq(payments.schoolId, ctx.schoolId)))
      .orderBy(asc(payments.receiptNo)),
    db
      .select({ id: refunds.id, paymentId: refunds.paymentId, amount: refunds.amount, status: refunds.status })
      .from(refunds)
      .innerJoin(payments, eq(refunds.paymentId, payments.id))
      .where(eq(payments.invoiceId, id)),
  ]);
  return { ...invoice, lines, payments: paymentRows, refunds: refundRows };
}

export async function loadDues(ctx: Ctx, top?: number) {
  const today = todayIso();
  const outstanding = sum(sql`${invoices.total} - ${invoices.paid}`);
  const oldestFirst = desc(sql`min(${invoices.dueOn})`);
  const dues = db
    .select({
      studentId: students.id,
      student: students.name,
      gender: students.gender,
      admissionNo: students.admissionNo,
      section: sql<string | null>`${grades.name} || ' ' || ${sections.name}`,
      outstanding,
      invoiceCount: sql<number>`count(*)`.mapWith(Number),
      overdue: sql<number>`count(*) filter (where ${invoices.dueOn} < ${today})`.mapWith(Number),
      oldestDue: sql<string>`min(${invoices.dueOn})`,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.studentId, students.id))
    .leftJoin(enrollments, and(eq(enrollments.studentId, students.id), eq(enrollments.yearId, ctx.year.id)))
    .leftJoin(sections, eq(enrollments.sectionId, sections.id))
    .leftJoin(grades, eq(sections.gradeId, grades.id))
    .where(and(eq(invoices.schoolId, ctx.schoolId), ne(invoices.status, "void"), sql`${invoices.total} > ${invoices.paid}`))
    .groupBy(students.id, grades.name, sections.name)
    .orderBy(...(top ? [desc(outstanding), oldestFirst] : [oldestFirst]));
  const rows = await (top ? dues.limit(top) : dues);
  const ids = rows.map((r) => r.studentId);
  const contacts = ids.length
    ? await db
        .select({ studentId: studentGuardians.studentId, name: guardians.name, phone: guardians.phone, email: guardians.email, isPrimary: studentGuardians.isPrimary })
        .from(studentGuardians)
        .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
        .where(inArray(studentGuardians.studentId, ids))
        .orderBy(desc(studentGuardians.isPrimary))
    : [];
  const byStudent = Map.groupBy(contacts, (c) => c.studentId);
  return rows.map((r) => {
    const own = byStudent.get(r.studentId) ?? [];
    return { ...r, guardian: own[0]?.name ?? null, phone: own[0]?.phone ?? null, emails: own.filter((c) => c.email).length };
  });
}

export type ReportKind = "daybook" | "methods" | "heads" | "dues" | "scholarship";
export type ReportColumn = { key: string; header: string; money?: boolean; align?: "right" };
export type Report = { title: string; columns: ReportColumn[]; rows: Record<string, string | number | null>[]; summary?: string };

export async function loadReport(ctx: Ctx, kind: ReportKind, from: string, to: string): Promise<Report> {
  if (kind === "daybook") {
    const rows = await db
      .select({ receiptNo: payments.receiptNo, receivedOn: payments.receivedOn, student: students.name, invoice: invoices.number, method: payments.method, reference: payments.reference, amount: payments.amount, by: user.name })
      .from(payments)
      .innerJoin(invoices, eq(payments.invoiceId, invoices.id))
      .innerJoin(students, eq(payments.studentId, students.id))
      .leftJoin(user, eq(payments.receivedBy, user.id))
      .where(and(eq(payments.schoolId, ctx.schoolId), gte(payments.receivedOn, from), lte(payments.receivedOn, to), sql`${payments.voidedAt} is null`))
      .orderBy(asc(payments.receivedOn), asc(payments.receiptNo));
    const total = rows.reduce((t, r) => t + r.amount, 0);
    return {
      title: "Day book",
      columns: [
        { key: "date", header: "Date" },
        { key: "receiptNo", header: "Receipt no.", align: "right" },
        { key: "student", header: "Student" },
        { key: "invoice", header: "Invoice no.", align: "right" },
        { key: "method", header: "Method" },
        { key: "reference", header: "Reference" },
        { key: "by", header: "Received by" },
        { key: "amount", header: "Amount", money: true, align: "right" },
      ],
      rows: rows.map((r) => ({ date: formatBs(r.receivedOn), receiptNo: r.receiptNo, student: r.student, invoice: r.invoice, method: METHOD_LABEL[r.method], reference: r.reference, by: r.by, amount: r.amount })),
      summary: `${rows.length} receipts, Rs ${(total / 100).toLocaleString("en-IN")} collected.`,
    };
  }
  if (kind === "methods") {
    const rows = await db
      .select({ method: payments.method, count: sql<number>`count(*)`.mapWith(Number), amount: sum(payments.amount) })
      .from(payments)
      .where(and(eq(payments.schoolId, ctx.schoolId), gte(payments.receivedOn, from), lte(payments.receivedOn, to), sql`${payments.voidedAt} is null`))
      .groupBy(payments.method);
    return {
      title: "Collection by method",
      columns: [{ key: "method", header: "Method" }, { key: "count", header: "Receipts", align: "right" }, { key: "amount", header: "Collected", money: true, align: "right" }],
      rows: rows.map((r) => ({ method: METHOD_LABEL[r.method], count: r.count, amount: r.amount })),
    };
  }
  if (kind === "heads") {
    const label = sql<string>`coalesce(${feeHeads.name}, ${invoiceLines.label})`;
    const rows = await db
      .select({ head: label, billed: sum(invoiceLines.amount), discount: sum(invoiceLines.discount) })
      .from(invoiceLines)
      .innerJoin(invoices, eq(invoiceLines.invoiceId, invoices.id))
      .leftJoin(feeHeads, eq(invoiceLines.headId, feeHeads.id))
      .where(and(eq(invoices.schoolId, ctx.schoolId), ne(invoices.status, "void"), gte(invoices.issuedOn, from), lte(invoices.issuedOn, to)))
      .groupBy(label)
      .orderBy(asc(label));
    return {
      title: "Head-wise summary",
      columns: [{ key: "head", header: "Fee head" }, { key: "billed", header: "Billed", money: true, align: "right" }, { key: "discount", header: "Discounts", money: true, align: "right" }, { key: "net", header: "Net billed", money: true, align: "right" }],
      rows: rows.map((r) => ({ head: r.head, billed: r.billed, discount: r.discount, net: r.billed - r.discount })),
      summary: "Invoices issued in the date range, grouped by fee head. Transport shows under its route.",
    };
  }
  if (kind === "dues") {
    const rows = await loadDues(ctx);
    return {
      title: "Dues",
      columns: [
        { key: "student", header: "Student" },
        { key: "admissionNo", header: "Admission no." },
        { key: "section", header: "Section" },
        { key: "guardian", header: "Guardian" },
        { key: "phone", header: "Phone" },
        { key: "overdue", header: "Overdue invoices", align: "right" },
        { key: "outstanding", header: "Outstanding", money: true, align: "right" },
      ],
      rows,
      summary: `${rows.length} students owe Rs ${(rows.reduce((t, r) => t + r.outstanding, 0) / 100).toLocaleString("en-IN")}.`,
    };
  }
  const [rows, [{ active }]] = await Promise.all([
    db
      .select({ student: students.name, admissionNo: students.admissionNo, section: sql<string | null>`${grades.name} || ' ' || ${sections.name}`, kind: concessions.kind, value: concessions.value, reason: concessions.reason, head: feeHeads.name })
      .from(concessions)
      .innerJoin(students, eq(concessions.studentId, students.id))
      .leftJoin(enrollments, and(eq(enrollments.studentId, students.id), eq(enrollments.yearId, ctx.year.id)))
      .leftJoin(sections, eq(enrollments.sectionId, sections.id))
      .leftJoin(grades, eq(sections.gradeId, grades.id))
      .leftJoin(feeHeads, eq(concessions.headId, feeHeads.id))
      .where(and(eq(concessions.schoolId, ctx.schoolId), eq(concessions.yearId, ctx.year.id), eq(concessions.isScholarship, true), eq(students.status, "active")))
      .orderBy(asc(students.name)),
    db
      .select({ active: sql<number>`count(*)`.mapWith(Number) })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active"))),
  ]);
  const holders = new Set(rows.map((r) => r.admissionNo)).size;
  return {
    title: "Scholarship quota",
    columns: [
      { key: "student", header: "Student" },
      { key: "admissionNo", header: "Admission no." },
      { key: "section", header: "Section" },
      { key: "applies", header: "Applies to" },
      { key: "discount", header: "Discount", align: "right" },
      { key: "reason", header: "Reason" },
    ],
    rows: rows.map((r) => ({ student: r.student, admissionNo: r.admissionNo, section: r.section, applies: r.head ?? "All heads", discount: r.kind === "percent" ? `${r.value}%` : `Rs ${(r.value / 100).toLocaleString("en-IN")}`, reason: r.reason })),
    summary: `${holders} of ${active} active students hold a scholarship${active ? ` (${((holders / active) * 100).toFixed(1)}%)` : ""}.`,
  };
}
