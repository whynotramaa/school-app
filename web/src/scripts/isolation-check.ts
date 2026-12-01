import "../seed/shim";
import { eq, inArray, is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import * as s from "@/db/schema";
import type { Ctx } from "@/server/context";
import { holidaysBetween, schoolDays } from "@/server/calendar";
import { sectionStudents } from "@/server/exams";
import { getGrades, getHouses, getLeaveTypes, getLevels, getPeriods, getRooms, getScale, getSections, getStaff, getStreams, getSubjects, getTerms, getYears } from "@/server/queries";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";
import { listStaff } from "@/server/staff";
import { listStudents, sectionRoster } from "@/server/students";
import { getBoard, listAssignments, listBuses, listRoutes, listStops, routeStudents } from "@/server/transport";

const run = Math.random().toString(36).slice(2, 8);
const seeded = new Set<string>();
const failures: string[] = [];
let checks = 0;

async function put(table: PgTable, values: Record<string, unknown>) {
  seeded.add(getTableConfig(table).name);
  const [row] = await (db.insert(table).values(values as never) as unknown as { returning(): Promise<{ id: string }[]> }).returning();
  return row.id;
}

async function seed(key: "a" | "b") {
  const tag = `iso-${run}-${key}`;
  const orgId = `${tag}-org`;
  await db.insert(s.organization).values({ id: orgId, name: tag, slug: tag, createdAt: new Date() });
  seeded.add("organization");
  const school = { schoolId: orgId };
  const day = key === "a" ? "2030-01-10" : "2030-01-20";
  const yearId = await put(s.academicYears, { ...school, bsYear: 2087, startsOn: "2030-04-14", endsOn: "2031-04-13", isCurrent: true });
  await put(s.terms, { ...school, yearId, name: tag, startsOn: "2030-04-14", endsOn: "2030-09-01", position: 1 });
  await put(s.calendarEntries, { ...school, kind: "holiday", title: tag, startsOn: day, endsOn: day });
  const levelId = await put(s.levels, { ...school, name: tag, kind: "basic", position: 1 });
  const gradeId = await put(s.grades, { ...school, levelId, name: tag, position: 1 });
  const roomId = await put(s.rooms, { ...school, name: tag });
  const staffId = await put(s.staff, { ...school, name: tag });
  const sectionId = await put(s.sections, { ...school, gradeId, name: tag, classTeacherId: staffId, roomId });
  await put(s.houses, { ...school, name: tag, color: "#349dff" });
  await put(s.streams, { ...school, name: tag });
  await put(s.subjects, { ...school, name: tag });
  await put(s.periods, { ...school, name: tag, startsAt: "09:00", endsAt: "09:45", position: 1 });
  await put(s.leaveTypes, { ...school, name: tag, annualDays: 5 });
  await put(s.gradingScales, { ...school, name: tag, bands: [{ min: 0, letter: "A", gpa: 4, remark: tag }] });
  const studentId = await put(s.students, { ...school, admissionNo: tag, name: tag });
  const guardianId = await put(s.guardians, { ...school, name: tag });
  await put(s.studentGuardians, { ...school, studentId, guardianId, relation: "Father", isPrimary: true });
  await put(s.enrollments, { ...school, yearId, studentId, sectionId, rollNo: 1 });
  const busId = await put(s.buses, { ...school, number: tag });
  const routeId = await put(s.routes, { ...school, name: tag, busId });
  const stopId = await put(s.stops, { ...school, routeId, name: tag, lat: 27.7, lng: 85.3, position: 1 });
  await put(s.transportAssignments, { ...school, yearId, studentId, pickupStopId: stopId, dropStopId: stopId });
  await put(s.trips, { ...school, routeId, kind: "pickup", on: day });
  return { tag, orgId, yearId, sectionId, routeId, levelId, day };
}

function expectNone(label: string, result: unknown, foreign: string) {
  checks++;
  if (JSON.stringify(result).includes(foreign)) failures.push(`${label} returned data from the other school`);
}

function expectOwn(label: string, result: unknown, own: string) {
  checks++;
  if (!JSON.stringify(result).includes(own)) failures.push(`${label} did not return its own data, so the check proves nothing`);
}

async function expectThrows(label: string, fn: () => Promise<unknown>) {
  checks++;
  try {
    await fn();
    failures.push(`${label} did not reject a foreign id`);
  } catch {}
}

async function main() {
  const a = await seed("a");
  const b = await seed("b");
  const ctxA = { schoolId: a.orgId } as Ctx;
  try {
    const own = (label: string, result: unknown) => {
      expectOwn(label, result, a.tag);
      expectNone(label, result, b.tag);
    };
    const cached = {
      getLevels, getGrades, getSections, getStaff, getSubjects, getStreams, getRooms, getHouses, getPeriods, getLeaveTypes, getYears, getTerms,
    };
    for (const [name, fn] of Object.entries(cached)) own(name, await fn(a.orgId));
    own("getScale", await getScale(a.orgId));
    own("listStaff", await listStaff(a.orgId));
    own("listStudents", await listStudents(a.orgId, a.yearId));
    own("sectionStudents", await sectionStudents(a.orgId, a.yearId, a.sectionId));
    own("sectionRoster", await sectionRoster(a.orgId, a.sectionId, a.yearId));
    own("listBuses", await listBuses(a.orgId));
    own("listRoutes", await listRoutes(a.orgId, a.yearId));
    own("listStops", await listStops(a.orgId));
    own("listAssignments", await listAssignments(a.orgId, a.yearId));
    own("routeStudents", await routeStudents(a.orgId, a.yearId, a.routeId, "pickup"));
    own("getBoard", await getBoard(a.orgId));
    expectOwn("holidaysBetween", [...(await holidaysBetween(a.orgId, "2030-01-01", "2030-01-31"))], a.day);
    expectNone("holidaysBetween", [...(await holidaysBetween(a.orgId, "2030-01-01", "2030-01-31"))], b.day);
    expectNone("schoolDays holiday", (await schoolDays(a.orgId, "2030-01-01", "2030-01-31")).includes(b.day) ? [b.day] : [], b.day);

    expectNone("listStudents with foreign year", await listStudents(a.orgId, b.yearId), b.tag);
    expectNone("sectionStudents with foreign ids", await sectionStudents(a.orgId, b.yearId, b.sectionId), b.tag);
    expectNone("sectionRoster with foreign ids", await sectionRoster(a.orgId, b.sectionId, b.yearId), b.tag);
    expectNone("routeStudents with foreign ids", await routeStudents(a.orgId, b.yearId, b.routeId, "pickup"), b.tag);
    expectNone("listStops with foreign route", await listStops(a.orgId, b.routeId), b.tag);
    expectNone("listAssignments with foreign year", await listAssignments(a.orgId, b.yearId), b.tag);

    await expectThrows("saveScoped update", () => saveScoped(s.levels, ctxA, b.levelId, { name: "hijacked", kind: "basic", position: 9 }));
    await removeScoped(s.levels, ctxA, b.levelId);
    await expectThrows("ownedIds", () => ownedIds(s.levels, ctxA, [b.levelId]));
    const [still] = await db.select({ name: s.levels.name }).from(s.levels).where(eq(s.levels.id, b.levelId));
    checks++;
    if (still?.name !== b.tag) failures.push("a school A context changed or deleted a school B row");
  } finally {
    const orgs = [a.orgId, b.orgId];
    await db.delete(s.enrollments).where(inArray(s.enrollments.schoolId, orgs));
    await db.delete(s.organization).where(inArray(s.organization.id, orgs));
  }
}

main()
  .then(() => {
    const tenant = (Object.values(s) as unknown[]).filter((t): t is PgTable => is(t, PgTable)).filter((t) => getTableConfig(t).columns.some((c) => c.name === "school_id"));
    const missing = tenant.map((t) => getTableConfig(t).name).filter((n) => !seeded.has(n));
    console.log(`${checks} checks, ${failures.length} failed`);
    console.log(`tenant tables not seeded (${missing.length}): ${missing.join(", ")}`);
    for (const f of failures) console.error(`FAIL ${f}`);
    process.exit(failures.length ? 1 : 0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
