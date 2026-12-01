import "server-only";
import { and, desc, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { gatePasses, guardians, infirmaryVisits, studentGuardians, students, user, visitors } from "@/db/schema";
import { addDays } from "@campus/core/bs";
import { emailLayout } from "@/lib/email";
import { RECORDS } from "@campus/core/roles";
import { UserError } from "@/server/action";
import type { Ctx } from "@/server/context";
import { enqueue } from "@/server/jobs";
import { getSections } from "@/server/queries";
import { listStudents } from "@/server/students";

export async function pickableStudents(ctx: Ctx) {
  const [rows, sections] = await Promise.all([listStudents(ctx.schoolId, ctx.year?.id), getSections(ctx.schoolId)]);
  const own = new Set(sections.filter((s) => ctx.staffId && s.classTeacherId === ctx.staffId).map((s) => s.id));
  return rows
    .filter((r) => r.status === "active" && (RECORDS.includes(ctx.role) || (r.sectionId && own.has(r.sectionId))))
    .map((r) => ({ id: r.id, name: r.name, admissionNo: r.admissionNo, section: r.section }));
}

export async function requirePickable(ctx: Ctx, studentId: string) {
  const rows = await pickableStudents(ctx);
  const student = rows.find((r) => r.id === studentId);
  if (!student) throw new UserError("You can't act for that student.");
  return student;
}

export async function notifyGuardians(tx: Tx, ctx: Ctx, studentId: string, subject: string, title: string, body: string) {
  const rows = await tx
    .select({ email: guardians.email })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(studentGuardians.studentId, studentId), eq(studentGuardians.schoolId, ctx.schoolId), isNotNull(guardians.email)));
  for (const email of new Set(rows.map((r) => r.email!))) await enqueue(tx, "email", { to: email, subject, html: emailLayout(title, body) });
}

export const dayRange = (date: string) => [new Date(`${date}T00:00:00+05:45`), new Date(`${addDays(date, 1)}T00:00:00+05:45`)] as const;
export const nptTime = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" });
export const nptDay = (d: Date) => new Date(d.getTime() + 5.75 * 3_600_000).toISOString().slice(0, 10);

export async function loadVisitors(schoolId: string, date: string) {
  const [from, to] = dayRange(date);
  return db
    .select()
    .from(visitors)
    .where(and(eq(visitors.schoolId, schoolId), gte(visitors.inAt, from), lt(visitors.inAt, to)))
    .orderBy(desc(visitors.inAt));
}

export async function loadGatePasses(ctx: Ctx) {
  const allowed = RECORDS.includes(ctx.role) ? null : (await pickableStudents(ctx)).map((s) => s.id);
  if (allowed && !allowed.length) return [];
  return db
    .select({ id: gatePasses.id, reason: gatePasses.reason, pickedUpBy: gatePasses.pickedUpBy, createdAt: gatePasses.createdAt, student: students.name, admissionNo: students.admissionNo, issuer: user.name })
    .from(gatePasses)
    .innerJoin(students, eq(gatePasses.studentId, students.id))
    .leftJoin(user, eq(gatePasses.issuedBy, user.id))
    .where(and(eq(gatePasses.schoolId, ctx.schoolId), allowed ? inArray(gatePasses.studentId, allowed) : undefined))
    .orderBy(desc(gatePasses.createdAt))
    .limit(500);
}

export async function loadInfirmary(schoolId: string) {
  return db
    .select({ id: infirmaryVisits.id, complaint: infirmaryVisits.complaint, action: infirmaryVisits.action, sentHome: infirmaryVisits.sentHome, createdAt: infirmaryVisits.createdAt, student: students.name, admissionNo: students.admissionNo })
    .from(infirmaryVisits)
    .innerJoin(students, eq(infirmaryVisits.studentId, students.id))
    .where(eq(infirmaryVisits.schoolId, schoolId))
    .orderBy(desc(infirmaryVisits.createdAt))
    .limit(500);
}
