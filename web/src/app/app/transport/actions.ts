"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { buses, enrollments, routes, stops, students, transportAssignments } from "@/db/schema";
import { formatBs } from "@campus/core/bs";
import { TRANSPORT } from "@campus/core/roles";
import { clockTime, VEHICLES } from "@campus/core/transport";
import { isoDate, optionalInt, optionalText, optionalUuid, requiredText, rupeesToPaisa, time, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { toXlsx } from "@/server/excel";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";
import { listAssignments, tripHistory } from "@/server/transport";

const optionalTime = z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), time.nullable()).optional().transform((v) => v ?? null);
const coordinate = (limit: number) => z.coerce.number({ message: "Enter a number" }).min(-limit, "Out of range").max(limit, "Out of range");

export const saveBus = action(
  TRANSPORT,
  z.object({
    id: optionalUuid,
    number: requiredText("Enter the vehicle number"),
    vehicle: z.enum(VEHICLES).default("bus"),
    plate: optionalText,
    capacity: optionalInt,
    driverName: optionalText,
    driverPhone: optionalText,
    helperName: optionalText,
  }),
  async ({ id, ...values }, ctx) => {
    await saveScoped(buses, ctx, id ?? undefined, values);
    revalidatePath("/app/transport/buses");
    return null;
  },
);

export const removeBus = action(TRANSPORT, z.object({ id: uuid }), async ({ id }, ctx) => {
  await removeScoped(buses, ctx, id);
  revalidatePath("/app/transport/buses");
  return null;
});

export const saveRoute = action(
  TRANSPORT,
  z.object({ id: optionalUuid, name: requiredText("Enter the route name"), busId: optionalUuid, monthlyFee: rupeesToPaisa }),
  async ({ id, ...values }, ctx) => {
    await ownedIds(buses, ctx, values.busId ? [values.busId] : []);
    const saved = await saveScoped(routes, ctx, id ?? undefined, values);
    revalidatePath("/app/transport/routes");
    return { id: saved };
  },
);

export const removeRoute = action(TRANSPORT, z.object({ id: uuid }), async ({ id }, ctx) => {
  await removeScoped(routes, ctx, id);
  revalidatePath("/app/transport/routes");
  return null;
});

export const saveStop = action(
  TRANSPORT,
  z.object({
    id: optionalUuid,
    routeId: uuid,
    name: requiredText("Enter the stop name"),
    lat: coordinate(90),
    lng: coordinate(180),
    pickupAt: optionalTime,
    dropAt: optionalTime,
  }),
  async ({ id, ...values }, ctx) => {
    await ownedIds(routes, ctx, [values.routeId]);
    if (id) {
      const updated = await db
        .update(stops)
        .set(values)
        .where(and(eq(stops.id, id), eq(stops.schoolId, ctx.schoolId), eq(stops.routeId, values.routeId)))
        .returning({ id: stops.id });
      if (!updated.length) throw new UserError("That stop no longer exists.");
    } else {
      const [last] = await db
        .select({ position: sql<number>`coalesce(max(${stops.position}), 0)::int` })
        .from(stops)
        .where(and(eq(stops.schoolId, ctx.schoolId), eq(stops.routeId, values.routeId)));
      await saveScoped(stops, ctx, undefined, { ...values, position: last.position + 1 });
    }
    revalidatePath(`/app/transport/routes/${values.routeId}`);
    return null;
  },
);

export const removeStop = action(TRANSPORT, z.object({ id: uuid }), async ({ id }, ctx) => {
  await removeScoped(stops, ctx, id);
  revalidatePath("/app/transport/routes/[id]", "page");
  return null;
});

export const moveStop = action(TRANSPORT, z.object({ id: uuid, direction: z.enum(["up", "down"]) }), async ({ id, direction }, ctx) => {
  const [stop] = await db.select({ routeId: stops.routeId }).from(stops).where(and(eq(stops.id, id), eq(stops.schoolId, ctx.schoolId)));
  if (!stop) throw new UserError("That stop no longer exists.");
  const ordered = await db
    .select({ id: stops.id })
    .from(stops)
    .where(and(eq(stops.schoolId, ctx.schoolId), eq(stops.routeId, stop.routeId)))
    .orderBy(asc(stops.position), asc(stops.id));
  const from = ordered.findIndex((s) => s.id === id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= ordered.length) return null;
  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
  await db.transaction(async (tx) => {
    for (const [index, s] of ordered.entries()) {
      await tx.update(stops).set({ position: index + 1 }).where(and(eq(stops.id, s.id), eq(stops.schoolId, ctx.schoolId)));
    }
  });
  revalidatePath(`/app/transport/routes/${stop.routeId}`);
  return null;
});

export const assignStudent = action(
  TRANSPORT,
  z.object({ studentId: uuid, pickupStopId: optionalUuid, dropStopId: optionalUuid }),
  async ({ studentId, pickupStopId, dropStopId }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    await ownedIds(students, ctx, [studentId]);
    await ownedIds(stops, ctx, [pickupStopId ?? "", dropStopId ?? ""]);
    await db
      .insert(transportAssignments)
      .values({ schoolId: ctx.schoolId, yearId: ctx.year.id, studentId, pickupStopId, dropStopId })
      .onConflictDoUpdate({ target: [transportAssignments.yearId, transportAssignments.studentId], set: { pickupStopId, dropStopId } });
    revalidatePath("/app/transport/assignments");
    return null;
  },
);

export const assignSection = action(
  TRANSPORT,
  z.object({ sectionId: uuid, pickupStopId: optionalUuid, dropStopId: optionalUuid }),
  async ({ sectionId, pickupStopId, dropStopId }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    if (!pickupStopId && !dropStopId) throw new UserError("Pick a pickup stop, a drop stop, or both.");
    await ownedIds(stops, ctx, [pickupStopId ?? "", dropStopId ?? ""]);
    const members = await db
      .select({ studentId: enrollments.studentId })
      .from(enrollments)
      .innerJoin(students, eq(enrollments.studentId, students.id))
      .where(and(eq(enrollments.schoolId, ctx.schoolId), eq(enrollments.yearId, ctx.year.id), eq(enrollments.sectionId, sectionId), eq(students.status, "active")));
    if (!members.length) throw new UserError("That section has no active students.");
    await db
      .insert(transportAssignments)
      .values(members.map((m) => ({ schoolId: ctx.schoolId, yearId: ctx.year.id, studentId: m.studentId, pickupStopId, dropStopId })))
      .onConflictDoUpdate({
        target: [transportAssignments.yearId, transportAssignments.studentId],
        set: {
          ...(pickupStopId ? { pickupStopId } : {}),
          ...(dropStopId ? { dropStopId } : {}),
        },
      });
    revalidatePath("/app/transport/assignments");
    return { count: members.length };
  },
);

export const exportAssignments = action(TRANSPORT, z.undefined(), async (_, ctx) => {
  if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
  const rows = await listAssignments(ctx.schoolId, ctx.year.id);
  return toXlsx(
    "Transport assignments",
    [
      { header: "Admission no", value: (r: (typeof rows)[number]) => r.admissionNo, width: 14 },
      { header: "Student", value: (r) => r.name, width: 28 },
      { header: "Class", value: (r) => r.section, width: 14 },
      { header: "Pickup route", value: (r) => r.pickupRoute, width: 20 },
      { header: "Pickup stop", value: (r) => r.pickup, width: 24 },
      { header: "Drop route", value: (r) => r.dropRoute, width: 20 },
      { header: "Drop stop", value: (r) => r.drop, width: 24 },
    ],
    rows,
  );
});

const historyFilter = z.object({ from: isoDate, to: isoDate, routeId: optionalUuid, lateOnly: z.boolean().optional() });

export const exportTrips = action(TRANSPORT, historyFilter, async (filter, ctx) => {
  const rows = await tripHistory(ctx.schoolId, filter);
  return toXlsx(
    "Trips",
    [
      { header: "Date (BS)", value: (r: (typeof rows)[number]) => formatBs(r.on, "short"), width: 16 },
      { header: "Date (AD)", value: (r) => r.on, width: 14 },
      { header: "Route", value: (r) => r.route, width: 24 },
      { header: "Trip", value: (r) => (r.kind === "pickup" ? "Pickup" : "Drop"), width: 10 },
      { header: "Started", value: (r) => clockTime(r.startedAt), width: 10 },
      { header: "Ended", value: (r) => clockTime(r.endedAt), width: 10 },
      { header: "Duration (min)", value: (r) => r.durationMinutes, width: 14 },
      { header: "Late (min)", value: (r) => r.lateMinutes, width: 12 },
    ],
    rows,
  );
});
