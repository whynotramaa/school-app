"use server";

import { and, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { staff, students } from "@/db/schema";
import { requireSchool } from "@/server/context";

export type SearchHit = { id: string; kind: "student" | "staff"; title: string; subtitle: string; href: string };

export async function search(query: string): Promise<SearchHit[]> {
  const ctx = await requireSchool();
  const q = query.trim();
  if (q.length < 2) return [];
  const pattern = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const [studentRows, staffRows] = await Promise.all([
    db
      .select({ id: students.id, name: students.name, admissionNo: students.admissionNo })
      .from(students)
      .where(and(eq(students.schoolId, ctx.schoolId), or(ilike(students.name, pattern), ilike(students.admissionNo, pattern))))
      .limit(6),
    db
      .select({ id: staff.id, name: staff.name, designation: staff.designation })
      .from(staff)
      .where(and(eq(staff.schoolId, ctx.schoolId), ilike(staff.name, pattern)))
      .limit(4),
  ]);
  return [
    ...studentRows.map((s) => ({ id: s.id, kind: "student" as const, title: s.name, subtitle: `Admission ${s.admissionNo}`, href: `/app/students/${s.id}` })),
    ...staffRows.map((s) => ({ id: s.id, kind: "staff" as const, title: s.name, subtitle: s.designation ?? "Staff", href: `/app/staff/${s.id}` })),
  ];
}
