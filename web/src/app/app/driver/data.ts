import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { routes, tripEvents, trips } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import type { Ctx } from "@/server/context";
import { one, type Params } from "@/server/loader";
import { routeStudents } from "@/server/transport";

export async function loadDriver(ctx: Ctx, q: Params) {
  const [routeRows, todays] = await Promise.all([
    db.select({ id: routes.id, name: routes.name }).from(routes).where(eq(routes.schoolId, ctx.schoolId)).orderBy(asc(routes.name)),
    db.select().from(trips).where(and(eq(trips.schoolId, ctx.schoolId), eq(trips.on, todayIso()))),
  ]);
  const running = todays.find((t) => t.startedAt && !t.endedAt);
  const routeId = routeRows.find((r) => r.id === one(q.route))?.id ?? running?.routeId ?? routeRows[0]?.id ?? null;
  const kind = q.kind === "drop" || q.kind === "pickup" ? q.kind : (running?.kind ?? "pickup");
  const trip = todays.find((t) => t.routeId === routeId && t.kind === kind) ?? null;
  const [riders, events] = await Promise.all([
    routeId && ctx.year ? routeStudents(ctx.schoolId, ctx.year.id, routeId, kind) : [],
    trip ? db.select({ studentId: tripEvents.studentId, kind: tripEvents.kind }).from(tripEvents).where(and(eq(tripEvents.tripId, trip.id), eq(tripEvents.schoolId, ctx.schoolId))) : [],
  ]);
  return {
    routes: routeRows.map((r) => ({ value: r.id, label: r.name })),
    routeId,
    kind,
    trip: trip ? { id: trip.id, state: !trip.startedAt ? ("idle" as const) : trip.endedAt ? ("done" as const) : ("active" as const) } : null,
    students: riders.map((s) => ({ id: s.id, name: s.name, admissionNo: s.admissionNo, stop: s.stop, boarded: events.some((e) => e.studentId === s.id && e.kind === "boarded"), dropped: events.some((e) => e.studentId === s.id && e.kind === "dropped") })),
  };
}
