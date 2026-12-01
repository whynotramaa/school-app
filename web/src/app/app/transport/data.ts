import "server-only";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routes } from "@/db/schema";
import { addDays, todayIso } from "@campus/core/bs";
import { clockTime } from "@campus/core/transport";
import type { Ctx } from "@/server/context";
import { isoParam, one, type Params } from "@/server/loader";
import { getSections, options } from "@/server/queries";
import { getBoard, listAssignments, listBuses, listRoutes, listStops, tripHistory } from "@/server/transport";

export async function loadBoard(ctx: Ctx) {
  return { initial: await getBoard(ctx.schoolId) };
}

export async function loadBuses(ctx: Ctx) {
  const rows = await listBuses(ctx.schoolId);
  return { rows: rows.map((r) => ({ id: r.id, number: r.number, vehicle: r.vehicle, plate: r.plate, capacity: r.capacity, driverName: r.driverName, driverPhone: r.driverPhone, helperName: r.helperName })) };
}

export async function loadRoutes(ctx: Ctx) {
  const [rows, buses] = await Promise.all([listRoutes(ctx.schoolId, ctx.year?.id), listBuses(ctx.schoolId)]);
  return { rows, buses: options(buses, (b) => b.number) };
}

export async function loadRoute(ctx: Ctx, id: string) {
  const [route] = await db.select().from(routes).where(and(eq(routes.id, id), eq(routes.schoolId, ctx.schoolId)));
  if (!route) notFound();
  const [stops, buses] = await Promise.all([listStops(ctx.schoolId, id), listBuses(ctx.schoolId)]);
  return {
    route: { id: route.id, name: route.name, busId: route.busId, monthlyFee: route.monthlyFee },
    buses: options(buses, (b) => b.number),
    stops: stops.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, pickupAt: s.pickupAt?.slice(0, 5) ?? null, dropAt: s.dropAt?.slice(0, 5) ?? null })),
  };
}

export async function loadAssignments(ctx: Ctx) {
  const [rows, routeRows, stops, sections] = await Promise.all([listAssignments(ctx.schoolId, ctx.year.id), listRoutes(ctx.schoolId, undefined), listStops(ctx.schoolId), getSections(ctx.schoolId)]);
  const routeName = new Map(routeRows.map((r) => [r.id, r.name]));
  return {
    rows,
    routes: routeRows.map((r) => ({ value: r.id, label: r.name })),
    stops: stops.map((s) => ({ value: s.id, label: `${routeName.get(s.routeId)} · ${s.name}`, routeId: s.routeId })),
    sections: sections.map((s) => ({ value: s.id, label: s.label })),
  };
}

export async function loadTripReport(ctx: Ctx, q: Params) {
  const to = isoParam(q.to) ?? todayIso();
  const from = isoParam(q.from) ?? addDays(to, -30);
  const routeId = one(q.route) ?? "";
  const lateOnly = one(q.late) === "1";
  const [rows, routeRows] = await Promise.all([tripHistory(ctx.schoolId, { from, to, routeId: routeId || null, lateOnly }), listRoutes(ctx.schoolId, undefined)]);
  return {
    filter: { from, to, routeId, lateOnly },
    routes: routeRows.map((r) => ({ value: r.id, label: r.name })),
    rows: rows.map((r) => ({ id: r.id, on: r.on, kind: r.kind, route: r.route, started: clockTime(r.startedAt), ended: clockTime(r.endedAt), duration: r.durationMinutes, late: r.lateMinutes })),
  };
}
