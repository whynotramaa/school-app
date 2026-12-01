"use server";

import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, isNull, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { routes, stops, tripEvents, tripPoints, trips } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import { emailLayout, escapeHtml } from "@/lib/email";
import { DRIVING } from "@campus/core/roles";
import { clockTime, mapsLink, minutesOfDay, timeToMinutes } from "@campus/core/transport";
import { optionalUuid, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { enqueue } from "@/server/jobs";
import { ownedIds } from "@/server/scoped";
import { alertApproaching, guardianEmails, routeStudents, sosRecipients } from "@/server/transport";

const tripKind = z.enum(["pickup", "drop"]);

async function activeTrip(schoolId: string, tripId: string) {
  const [trip] = await db
    .select({ id: trips.id, routeId: trips.routeId, kind: trips.kind, route: routes.name })
    .from(trips)
    .innerJoin(routes, eq(trips.routeId, routes.id))
    .where(and(eq(trips.id, tripId), eq(trips.schoolId, schoolId), isNotNull(trips.startedAt), isNull(trips.endedAt)));
  if (!trip) throw new UserError("That trip is not running.");
  return trip;
}

export const startTrip = action(DRIVING, z.object({ routeId: uuid, kind: tripKind }), async ({ routeId, kind }, ctx) => {
  await ownedIds(routes, ctx, [routeId]);
  const on = todayIso();
  const [existing] = await db
    .select({ endedAt: trips.endedAt })
    .from(trips)
    .where(and(eq(trips.schoolId, ctx.schoolId), eq(trips.routeId, routeId), eq(trips.kind, kind), eq(trips.on, on)));
  if (existing) throw new UserError(existing.endedAt ? "This trip already ran today." : "This trip is already running.");
  const [first] = await db
    .select({ pickupAt: stops.pickupAt })
    .from(stops)
    .where(and(eq(stops.schoolId, ctx.schoolId), eq(stops.routeId, routeId)))
    .orderBy(asc(stops.position))
    .limit(1);
  const startedAt = new Date();
  const lateMinutes = kind === "pickup" && first?.pickupAt ? Math.max(0, minutesOfDay(startedAt) - timeToMinutes(first.pickupAt)) : 0;
  await db.insert(trips).values({ schoolId: ctx.schoolId, routeId, kind, on, startedAt, lateMinutes });
  revalidatePath("/app/driver");
  return null;
});

export const endTrip = action(DRIVING, z.object({ tripId: uuid }), async ({ tripId }, ctx) => {
  await activeTrip(ctx.schoolId, tripId);
  await db.update(trips).set({ endedAt: new Date() }).where(and(eq(trips.id, tripId), eq(trips.schoolId, ctx.schoolId)));
  revalidatePath("/app/driver");
  return null;
});

export const markStudent = action(
  DRIVING,
  z.object({ tripId: uuid, studentId: uuid, kind: z.enum(["boarded", "dropped"]) }),
  async ({ tripId, studentId, kind }, ctx) => {
    const trip = await activeTrip(ctx.schoolId, tripId);
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    const rider = (await routeStudents(ctx.schoolId, ctx.year.id, trip.routeId, trip.kind)).find((s) => s.id === studentId);
    if (!rider) throw new UserError("That student is not on this route.");
    const [done] = await db
      .select({ id: tripEvents.id })
      .from(tripEvents)
      .where(and(eq(tripEvents.tripId, tripId), eq(tripEvents.studentId, studentId), eq(tripEvents.kind, kind)));
    if (done) return null;
    await db.transaction(async (tx) => {
      await tx.insert(tripEvents).values({ schoolId: ctx.schoolId, tripId, studentId, kind, stopId: rider.stopId });
      const verb = kind === "boarded" ? "boarded the bus" : "got off the bus";
      for (const c of await guardianEmails(ctx.schoolId, [studentId])) {
        if (!c.email) continue;
        const body = `${escapeHtml(rider.name)} ${verb} at ${escapeHtml(rider.stop)} at ${clockTime(new Date())}.`;
        await enqueue(
          tx,
          "email",
          { to: c.email, subject: `${rider.name} ${verb}`, html: emailLayout(kind === "boarded" ? "Boarded the bus" : "Dropped off", body) },
          { dedupeKey: `trip-event:${tripId}:${studentId}:${kind}:${c.guardianId}` },
        );
      }
    });
    revalidatePath("/app/driver");
    return null;
  },
);

export const sendSos = action(
  DRIVING,
  z.object({ tripId: optionalUuid, lat: z.number().min(-90).max(90).nullable().optional(), lng: z.number().min(-180).max(180).nullable().optional() }),
  async ({ tripId, lat, lng }, ctx) => {
    const trip = tripId ? await activeTrip(ctx.schoolId, tripId) : null;
    let at = lat != null && lng != null ? { lat, lng } : null;
    if (!at && trip) {
      const [last] = await db
        .select({ lat: tripPoints.lat, lng: tripPoints.lng })
        .from(tripPoints)
        .where(and(eq(tripPoints.tripId, trip.id), eq(tripPoints.schoolId, ctx.schoolId)))
        .orderBy(desc(tripPoints.at))
        .limit(1);
      at = last ?? null;
    }
    const recipients = await sosRecipients(ctx.schoolId);
    const minute = Math.floor(Date.now() / 60_000);
    const where = trip ? `on ${escapeHtml(trip.route)}` : "";
    const body = `${escapeHtml(ctx.user.name)} pressed SOS ${where} at ${clockTime(new Date())}. Call them now.`;
    await db.transaction(async (tx) => {
      for (const r of recipients) {
        await enqueue(
          tx,
          "email",
          { to: r.email, subject: "SOS from the bus", html: emailLayout("SOS from the bus", body, at ? { label: "Open last location", href: mapsLink(at.lat, at.lng) } : undefined) },
          { dedupeKey: `sos:${ctx.userId}:${minute}:${r.email}` },
        );
      }
      await audit(tx, ctx, "sos", trip?.id ?? ctx.userId, "sos", null, { route: trip?.route ?? null, location: at });
    });
    return { notified: recipients.length };
  },
);

export const recordPoint = action(
  DRIVING,
  z.object({ tripId: uuid, lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), speed: z.number().min(0).nullable().optional() }),
  async ({ tripId, lat, lng, speed }, ctx) => {
    const trip = await activeTrip(ctx.schoolId, tripId);
    const point = { lat, lng, speed: speed ?? null };
    await db.insert(tripPoints).values({ schoolId: ctx.schoolId, tripId, ...point });
    if (ctx.year) await alertApproaching({ id: tripId, schoolId: ctx.schoolId, routeId: trip.routeId, kind: trip.kind }, ctx.year.id, point);
    return null;
  },
);
