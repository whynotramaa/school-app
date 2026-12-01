import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  buses,
  enrollments,
  grades,
  guardians,
  member,
  routes,
  sections,
  stops,
  studentGuardians,
  students,
  transportAssignments,
  tripPoints,
  trips,
  user,
} from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { APPROACH_MINUTES, distanceKm, etaMinutes } from "@campus/core/transport";
import { todayIso } from "@campus/core/bs";
import { enqueue } from "@/server/jobs";

export type TripKind = "pickup" | "drop";

export const listBuses = (schoolId: string) => db.select().from(buses).where(eq(buses.schoolId, schoolId)).orderBy(asc(buses.number));

export async function listRoutes(schoolId: string, yearId: string | undefined) {
  const [rows, stopRows, assignments] = await Promise.all([
    db
      .select({ id: routes.id, name: routes.name, monthlyFee: routes.monthlyFee, busId: routes.busId, bus: buses.number })
      .from(routes)
      .leftJoin(buses, eq(routes.busId, buses.id))
      .where(eq(routes.schoolId, schoolId))
      .orderBy(asc(routes.name)),
    db.select({ id: stops.id, routeId: stops.routeId }).from(stops).where(eq(stops.schoolId, schoolId)),
    yearId
      ? db
          .select({ studentId: transportAssignments.studentId, pickup: transportAssignments.pickupStopId, drop: transportAssignments.dropStopId })
          .from(transportAssignments)
          .where(and(eq(transportAssignments.schoolId, schoolId), eq(transportAssignments.yearId, yearId)))
      : [],
  ]);
  const routeOf = new Map(stopRows.map((s) => [s.id, s.routeId]));
  return rows.map((r) => {
    const onRoute = new Set<string>();
    for (const a of assignments) {
      if ((a.pickup && routeOf.get(a.pickup) === r.id) || (a.drop && routeOf.get(a.drop) === r.id)) onRoute.add(a.studentId);
    }
    return { ...r, stops: stopRows.filter((s) => s.routeId === r.id).length, students: onRoute.size };
  });
}

export const listStops = (schoolId: string, routeId?: string) =>
  db
    .select()
    .from(stops)
    .where(and(eq(stops.schoolId, schoolId), routeId ? eq(stops.routeId, routeId) : undefined))
    .orderBy(asc(stops.routeId), asc(stops.position));

export async function listAssignments(schoolId: string, yearId: string) {
  const pickup = alias(stops, "pickup_stop");
  const drop = alias(stops, "drop_stop");
  const pickupRoute = alias(routes, "pickup_route");
  const dropRoute = alias(routes, "drop_route");
  return db
    .select({
      studentId: students.id,
      name: students.name,
      admissionNo: students.admissionNo,
      sectionId: sections.id,
      section: sql<string>`${grades.name} || ' ' || ${sections.name}`,
      pickupStopId: transportAssignments.pickupStopId,
      dropStopId: transportAssignments.dropStopId,
      pickup: pickup.name,
      drop: drop.name,
      pickupRouteId: pickup.routeId,
      dropRouteId: drop.routeId,
      pickupRoute: pickupRoute.name,
      dropRoute: dropRoute.name,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(sections, eq(enrollments.sectionId, sections.id))
    .innerJoin(grades, eq(sections.gradeId, grades.id))
    .leftJoin(transportAssignments, and(eq(transportAssignments.studentId, students.id), eq(transportAssignments.yearId, yearId)))
    .leftJoin(pickup, eq(transportAssignments.pickupStopId, pickup.id))
    .leftJoin(drop, eq(transportAssignments.dropStopId, drop.id))
    .leftJoin(pickupRoute, eq(pickup.routeId, pickupRoute.id))
    .leftJoin(dropRoute, eq(drop.routeId, dropRoute.id))
    .where(and(eq(enrollments.schoolId, schoolId), eq(enrollments.yearId, yearId), eq(students.status, "active")))
    .orderBy(asc(grades.position), asc(sections.name), asc(students.name));
}

export async function routeStudents(schoolId: string, yearId: string, routeId: string, kind: TripKind) {
  const stopColumn = kind === "pickup" ? transportAssignments.pickupStopId : transportAssignments.dropStopId;
  return db
    .select({ id: students.id, name: students.name, admissionNo: students.admissionNo, stopId: stops.id, stop: stops.name })
    .from(transportAssignments)
    .innerJoin(stops, eq(stopColumn, stops.id))
    .innerJoin(students, eq(transportAssignments.studentId, students.id))
    .where(and(eq(transportAssignments.schoolId, schoolId), eq(transportAssignments.yearId, yearId), eq(stops.routeId, routeId), eq(students.status, "active")))
    .orderBy(asc(stops.position), asc(students.name));
}

export function guardianEmails(schoolId: string, studentIds: string[]) {
  if (!studentIds.length) return Promise.resolve([]);
  return db
    .select({ studentId: studentGuardians.studentId, guardianId: guardians.id, email: guardians.email })
    .from(studentGuardians)
    .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
    .where(and(eq(studentGuardians.schoolId, schoolId), inArray(studentGuardians.studentId, studentIds)));
}

export type BoardRow = {
  key: string;
  routeId: string;
  route: string;
  bus: string | null;
  vehicle: "bus" | "van" | null;
  kind: TripKind;
  status: "not-started" | "on-route" | "arrived";
  tripId: string | null;
  startedAt: string | null;
  endedAt: string | null;
  lateMinutes: number;
  last: { lat: number; lng: number; at: string; speed: number | null } | null;
  stops: { id: string; name: string; lat: number; lng: number }[];
};

export async function getBoard(schoolId: string): Promise<BoardRow[]> {
  const [routeRows, stopRows, tripRows] = await Promise.all([
    db
      .select({ id: routes.id, name: routes.name, bus: buses.number, vehicle: buses.vehicle })
      .from(routes)
      .leftJoin(buses, eq(routes.busId, buses.id))
      .where(eq(routes.schoolId, schoolId))
      .orderBy(asc(routes.name)),
    listStops(schoolId),
    db.select().from(trips).where(and(eq(trips.schoolId, schoolId), eq(trips.on, todayIso()))),
  ]);
  const activeIds = tripRows.filter((t) => t.startedAt && !t.endedAt).map((t) => t.id);
  const points = activeIds.length
    ? await db
        .selectDistinctOn([tripPoints.tripId], { tripId: tripPoints.tripId, lat: tripPoints.lat, lng: tripPoints.lng, speed: tripPoints.speed, at: tripPoints.at })
        .from(tripPoints)
        .where(and(eq(tripPoints.schoolId, schoolId), inArray(tripPoints.tripId, activeIds)))
        .orderBy(tripPoints.tripId, desc(tripPoints.at))
    : [];
  const rows: BoardRow[] = [];
  for (const r of routeRows) {
    for (const kind of ["pickup", "drop"] as const) {
      const trip = tripRows.find((t) => t.routeId === r.id && t.kind === kind);
      const active = !!trip?.startedAt && !trip.endedAt;
      const point = active ? points.find((p) => p.tripId === trip.id) : undefined;
      rows.push({
        key: `${r.id}:${kind}`,
        routeId: r.id,
        route: r.name,
        bus: r.bus,
        vehicle: r.vehicle,
        kind,
        status: !trip?.startedAt ? "not-started" : active ? "on-route" : "arrived",
        tripId: trip?.id ?? null,
        startedAt: trip?.startedAt?.toISOString() ?? null,
        endedAt: trip?.endedAt?.toISOString() ?? null,
        lateMinutes: trip?.lateMinutes ?? 0,
        last: point ? { lat: point.lat, lng: point.lng, at: point.at.toISOString(), speed: point.speed } : null,
        stops: stopRows.filter((s) => s.routeId === r.id).map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng })),
      });
    }
  }
  return rows;
}

export type HistoryFilter = { from: string; to: string; routeId?: string | null; lateOnly?: boolean };

export function tripHistory(schoolId: string, f: HistoryFilter) {
  return db
    .select({
      id: trips.id,
      on: trips.on,
      kind: trips.kind,
      route: routes.name,
      startedAt: trips.startedAt,
      endedAt: trips.endedAt,
      lateMinutes: trips.lateMinutes,
      durationMinutes: sql<number | null>`case when ${trips.startedAt} is not null and ${trips.endedAt} is not null then round(extract(epoch from (${trips.endedAt} - ${trips.startedAt})) / 60)::int end`,
    })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .where(
      and(
        eq(trips.schoolId, schoolId),
        gte(trips.on, f.from),
        lte(trips.on, f.to),
        f.routeId ? eq(trips.routeId, f.routeId) : undefined,
        f.lateOnly ? sql`${trips.lateMinutes} > 0` : undefined,
      ),
    )
    .orderBy(desc(trips.on), asc(routes.name));
}

export async function sosRecipients(schoolId: string) {
  return db
    .select({ email: user.email })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(and(eq(member.organizationId, schoolId), inArray(member.role, ["owner", "principal", "transport"])));
}

export async function alertApproaching(
  trip: { id: string; schoolId: string; routeId: string; kind: TripKind },
  yearId: string,
  point: { lat: number; lng: number; speed: number | null },
) {
  const routeStops = await listStops(trip.schoolId, trip.routeId);
  const near = routeStops.filter((s) => etaMinutes(distanceKm(point, s), point.speed) <= APPROACH_MINUTES);
  if (!near.length) return;
  const nearIds = new Set(near.map((s) => s.id));
  const riders = (await routeStudents(trip.schoolId, yearId, trip.routeId, trip.kind)).filter((s) => nearIds.has(s.stopId));
  const contacts = await guardianEmails(trip.schoolId, riders.map((s) => s.id));
  const action = trip.kind === "pickup" ? "pick up" : "drop off";
  for (const c of contacts) {
    const rider = riders.find((s) => s.id === c.studentId);
    if (!c.email || !rider) continue;
    const body = `The bus is about ${APPROACH_MINUTES} minutes from ${escapeHtml(rider.stop)} to ${action} ${escapeHtml(rider.name)}.`;
    await enqueue(
      db,
      "email",
      { to: c.email, subject: `Bus approaching ${rider.stop}`, html: emailLayout("Bus approaching", body) },
      { dedupeKey: `approach:${trip.id}:${rider.stopId}:${c.guardianId}` },
    );
  }
}
