import "server-only";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { calendarEntries } from "@/db/schema";
import { addDays, daysBetween, weekday } from "@campus/core/bs";

const SATURDAY = 6;

export async function holidaysBetween(schoolId: string, from: string, to: string) {
  const rows = await db
    .select({ startsOn: calendarEntries.startsOn, endsOn: calendarEntries.endsOn })
    .from(calendarEntries)
    .where(and(eq(calendarEntries.schoolId, schoolId), eq(calendarEntries.kind, "holiday"), lte(calendarEntries.startsOn, to), gte(calendarEntries.endsOn, from)));
  const days = new Set<string>();
  for (const r of rows) for (let d = r.startsOn; d <= r.endsOn; d = addDays(d, 1)) days.add(d);
  return days;
}

export async function schoolDays(schoolId: string, from: string, to: string) {
  const holidays = await holidaysBetween(schoolId, from, to);
  const days: string[] = [];
  for (let i = 0; i <= daysBetween(from, to); i++) {
    const day = addDays(from, i);
    if (weekday(day) !== SATURDAY && !holidays.has(day)) days.push(day);
  }
  return days;
}
