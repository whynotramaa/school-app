import "server-only";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, students } from "@/db/schema";
import { BS_MONTHS, adToBs, bsMonthEnd, bsMonthStart } from "@campus/core/bs";
import type { Ctx } from "@/server/context";
import { getSections } from "@/server/queries";

export async function enrollmentReport(ctx: Ctx) {
  const year = ctx.year.bsYear;
  const first = bsMonthStart(year, 1);
  const last = bsMonthEnd(year, 12);
  const [sections, counts, joined, left] = await Promise.all([
    getSections(ctx.schoolId),
    db
      .select({
        sectionId: enrollments.sectionId,
        female: sql<number>`count(*) filter (where ${students.gender} = 'female')`.mapWith(Number),
        male: sql<number>`count(*) filter (where ${students.gender} = 'male')`.mapWith(Number),
        other: sql<number>`count(*) filter (where ${students.gender} = 'other' or ${students.gender} is null)`.mapWith(Number),
      })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(students.status, "active")))
      .groupBy(enrollments.sectionId),
    db.select({ on: students.joinedOn }).from(students).where(and(eq(students.schoolId, ctx.schoolId), gte(students.joinedOn, first), lte(students.joinedOn, last))),
    db.select({ on: students.leftOn }).from(students).where(and(eq(students.schoolId, ctx.schoolId), gte(students.leftOn, first), lte(students.leftOn, last))),
  ]);
  const by = new Map(counts.map((c) => [c.sectionId, c]));
  const rows = sections.map((s) => {
    const c = by.get(s.id);
    const female = c?.female ?? 0;
    const male = c?.male ?? 0;
    const other = c?.other ?? 0;
    return { id: s.id, grade: s.gradeName, section: s.name, female, male, other, total: female + male + other };
  });
  const bucket = (dates: (string | null)[]) => {
    const n = Array<number>(12).fill(0);
    for (const d of dates) if (d) n[adToBs(d).month - 1]++;
    return n;
  };
  const admitted = bucket(joined.map((r) => r.on));
  const leavers = bucket(left.map((r) => r.on));
  const months = BS_MONTHS.map((name, i) => ({ month: name, admitted: admitted[i], left: leavers[i] }));
  return { year, rows, months };
}
