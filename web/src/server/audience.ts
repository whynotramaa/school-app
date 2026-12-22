import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, enrollments, grades, guardians, routes, sections, staff, stops, studentGuardians, students, transportAssignments, type Audience } from "@/db/schema";
import { once } from "@/server/once";
import { getGrades, getLevels, getSections } from "@/server/queries";

export type Recipient = { key: string; name: string; email: string | null; userId: string | null; kind: "guardian" | "staff"; guardianId: string | null; children: string[] };
export type AudienceStudent = { id: string; name: string; admissionNo: string; section: string };

const list = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

export async function audienceLabel(schoolId: string, audience: Audience) {
  if (audience.kind === "school") return "Whole school";
  if (audience.kind === "staff") return "Staff";
  const wanted = new Set(audience.ids);
  const names =
    audience.kind === "level"
      ? (await getLevels(schoolId)).filter((r) => wanted.has(r.id)).map((r) => r.name)
      : audience.kind === "grade"
        ? (await getGrades(schoolId)).filter((r) => wanted.has(r.id)).map((r) => r.name)
        : audience.kind === "section"
          ? (await getSections(schoolId)).filter((r) => wanted.has(r.id)).map((r) => r.label)
          : (await db.select({ name: routes.name }).from(routes).where(and(eq(routes.schoolId, schoolId), inArray(routes.id, audience.ids))).orderBy(asc(routes.name))).map((r) => r.name);
  return names.length ? list.format(names) : "No one yet";
}

async function audienceStudents(schoolId: string, yearId: string, audience: Audience): Promise<AudienceStudent[]> {
  if (audience.kind === "staff") return [];
  let routeStudents: string[] | null = null;
  if (audience.kind === "route") {
    const rows = await db
      .selectDistinct({ id: transportAssignments.studentId, pickup: transportAssignments.pickupStopId, drop: transportAssignments.dropStopId })
      .from(transportAssignments)
      .where(and(eq(transportAssignments.schoolId, schoolId), eq(transportAssignments.yearId, yearId)));
    const onRoute = await db.select({ id: stops.id }).from(stops).where(and(eq(stops.schoolId, schoolId), inArray(stops.routeId, audience.ids)));
    const stopIds = new Set(onRoute.map((s) => s.id));
    routeStudents = rows.filter((r) => (r.pickup && stopIds.has(r.pickup)) || (r.drop && stopIds.has(r.drop))).map((r) => r.id);
    if (!routeStudents.length) return [];
  }
  const scope =
    audience.kind === "level" ? inArray(grades.levelId, audience.ids)
    : audience.kind === "grade" ? inArray(sections.gradeId, audience.ids)
    : audience.kind === "section" ? inArray(sections.id, audience.ids)
    : routeStudents ? inArray(students.id, routeStudents)
    : undefined;
  const rows = await db
    .select({ id: students.id, name: students.name, admissionNo: students.admissionNo, grade: grades.name, section: sections.name })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .innerJoin(grades, eq(sections.gradeId, grades.id))
    .where(and(eq(enrollments.schoolId, schoolId), eq(enrollments.yearId, yearId), eq(students.status, "active"), scope))
    .orderBy(asc(grades.position), asc(sections.name), asc(enrollments.rollNo));
  return rows.map((r) => ({ id: r.id, name: r.name, admissionNo: r.admissionNo, section: `${r.grade} ${r.section}` }));
}

const currentYear = once(async (schoolId: string) => (await db.select({ id: academicYears.id }).from(academicYears).where(and(eq(academicYears.schoolId, schoolId), eq(academicYears.isCurrent, true))))[0]);

export async function resolveAudience(schoolId: string, audience: Audience) {
  const year = await currentYear(schoolId);
  const [label, studentRows] = await Promise.all([audienceLabel(schoolId, audience), year ? audienceStudents(schoolId, year.id, audience) : Promise.resolve([])]);

  const links = studentRows.length
    ? await db
        .select({ guardianId: guardians.id, name: guardians.name, email: guardians.email, userId: guardians.userId, studentId: studentGuardians.studentId })
        .from(studentGuardians)
        .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
        .where(and(eq(studentGuardians.schoolId, schoolId), inArray(studentGuardians.studentId, studentRows.map((s) => s.id))))
    : [];
  const studentName = new Map(studentRows.map((s) => [s.id, s.name]));
  const byGuardian = new Map<string, Recipient>();
  for (const link of links) {
    const existing = byGuardian.get(link.guardianId);
    const child = studentName.get(link.studentId)!;
    if (existing) existing.children.push(child);
    else byGuardian.set(link.guardianId, { key: `g:${link.guardianId}`, name: link.name, email: link.email, userId: link.userId, kind: "guardian", guardianId: link.guardianId, children: [child] });
  }

  const people =
    audience.kind === "school" || audience.kind === "staff"
      ? await db.select({ id: staff.id, name: staff.name, email: staff.email, userId: staff.userId, designation: staff.designation }).from(staff).where(and(eq(staff.schoolId, schoolId), eq(staff.status, "active"))).orderBy(asc(staff.name))
      : [];
  const staffRecipients: Recipient[] = people.map((p) => ({ key: `s:${p.id}`, name: p.name, email: p.email, userId: p.userId, kind: "staff", guardianId: null, children: p.designation ? [p.designation] : [] }));

  const guardianRecipients = [...byGuardian.values()];
  return { label, students: studentRows, guardians: guardianRecipients, staff: staffRecipients, recipients: [...guardianRecipients, ...staffRecipients] };
}

export type ResolvedAudience = Awaited<ReturnType<typeof resolveAudience>>;

export async function audienceOptions(schoolId: string) {
  const [lv, gr, sc, rt] = await Promise.all([
    getLevels(schoolId),
    getGrades(schoolId),
    getSections(schoolId),
    db.select({ id: routes.id, name: routes.name }).from(routes).where(eq(routes.schoolId, schoolId)).orderBy(asc(routes.name)),
  ]);
  return {
    level: lv.map((r) => ({ value: r.id, label: r.name })),
    grade: gr.map((r) => ({ value: r.id, label: r.name })),
    section: sc.map((r) => ({ value: r.id, label: r.label })),
    route: rt.map((r) => ({ value: r.id, label: r.name })),
  };
}

export type AudienceOptions = Awaited<ReturnType<typeof audienceOptions>>;
