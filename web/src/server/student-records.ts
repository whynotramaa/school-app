import "server-only";
import { and, asc, desc, eq, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, exams, invoices, pickupPersons } from "@/db/schema";
import { todayBs, todayIso } from "@campus/core/bs";
import { displayStatus, MONTH_OPTIONS } from "@campus/core/fees";
import { canSeeStudent, monthKey, studentMonth } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { loadLedger } from "@/server/exams";
import { fileUrl } from "@/server/files";

export async function studentAttendance(ctx: Ctx, studentId: string) {
  if (ctx.role === "accountant" || !(await canSeeStudent(ctx, studentId))) return null;
  const month = todayBs();
  const [enrolled] = ctx.year
    ? await db.select({ sectionId: enrollments.sectionId }).from(enrollments).where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.studentId, studentId), eq(enrollments.yearId, ctx.year.id)))
    : [];
  const report = await studentMonth(ctx, studentId, month);
  return { report, month: monthKey(month), sectionId: enrolled?.sectionId ?? null, absences: report.records.filter((r) => r.status === "absent").slice(0, 5) };
}

export async function studentResults(ctx: Ctx, studentId: string) {
  if (!(await canSeeStudent(ctx, studentId))) return null;
  const published = await db
    .select({ id: exams.id, name: exams.name, publishAt: exams.publishAt, sectionId: enrollments.sectionId })
    .from(exams)
    .innerJoin(enrollments, and(eq(enrollments.yearId, exams.yearId), eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.studentId, studentId)))
    .where(and(eq(exams.schoolId, ctx.schoolId), eq(exams.status, "published"), lte(exams.publishAt, new Date())))
    .orderBy(desc(exams.publishAt))
    .limit(8);
  const ledgers = await Promise.all(published.map((e) => loadLedger(ctx, e.id, e.sectionId)));
  return published
    .map((exam, i) => {
      const ledger = ledgers[i];
      const row = ledger.rows.find((r) => r.student.id === studentId);
      return row?.overall.complete ? { exam: { id: exam.id, name: exam.name, sectionId: exam.sectionId }, overall: row.overall, rank: row.rank, subjects: ledger.subjects.filter((s) => row.bySubject.has(s.id)).map((s) => ({ name: s.name, ...row.bySubject.get(s.id)! })) } : null;
    })
    .filter((r) => r !== null)
    .reverse();
}

export async function studentFees(ctx: Ctx, studentId: string, limit = 5) {
  const scope = and(eq(invoices.schoolId, ctx.schoolId), eq(invoices.studentId, studentId));
  const [recent, [owing]] = await Promise.all([
    db.select().from(invoices).where(scope).orderBy(desc(invoices.number)).limit(limit),
    db
      .select({ amount: sql<number>`coalesce(sum(${invoices.total} - ${invoices.paid}), 0)`.mapWith(Number), nextDue: sql<string | null>`min(${invoices.dueOn}) filter (where ${invoices.total} > ${invoices.paid})` })
      .from(invoices)
      .where(and(scope, ne(invoices.status, "void"))),
  ]);
  const today = todayIso();
  return {
    owing: owing.amount,
    nextDue: owing.amount > 0 ? owing.nextDue : null,
    invoices: recent.map((inv) => ({ id: inv.id, number: inv.number, period: `${MONTH_OPTIONS[inv.bsMonth - 1].label} ${inv.bsYear}`, total: inv.total, paid: inv.paid, dueOn: inv.dueOn, status: displayStatus(inv.status, inv.dueOn, today) })),
  };
}

export async function studentPickup(ctx: Ctx, studentId: string) {
  const rows = await db
    .select()
    .from(pickupPersons)
    .where(and(eq(pickupPersons.studentId, studentId), eq(pickupPersons.schoolId, ctx.schoolId)))
    .orderBy(asc(pickupPersons.name));
  return Promise.all(rows.map(async (r) => ({ id: r.id, name: r.name, relation: r.relation, phone: r.phone, photoUrl: await fileUrl(r.photoKey) })));
}
