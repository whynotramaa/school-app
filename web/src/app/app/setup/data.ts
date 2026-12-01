import "server-only";
import { and, asc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { calendarEntries, gradeSubjects, schoolProfile } from "@/db/schema";
import { ACADEMIC, LEADERS } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { getGrades, getHouses, getLeaveTypes, getLevels, getPeriods, getRooms, getScale, getSections, getStaff, getStreams, getSubjects, getTerms, getYears, options } from "@/server/queries";

export async function loadProfile(ctx: Ctx) {
  const [profile] = await db.select().from(schoolProfile).where(eq(schoolProfile.schoolId, ctx.schoolId));
  const [logoUrl, signatureUrl] = await Promise.all([fileUrl(profile?.logoKey), fileUrl(profile?.principalSignatureKey)]);
  return { canEdit: LEADERS.includes(ctx.role), name: ctx.school.name, profile: { ...profile, brandColor: profile?.brandColor ?? "#349dff" }, logoUrl, signatureUrl };
}

export async function loadYears(ctx: Ctx) {
  const [years, terms] = await Promise.all([getYears(ctx.schoolId), getTerms(ctx.schoolId)]);
  return { years, terms };
}

export async function loadCalendarSetup(ctx: Ctx) {
  const entries = await db
    .select()
    .from(calendarEntries)
    .where(and(eq(calendarEntries.schoolId, ctx.schoolId), gte(calendarEntries.endsOn, ctx.year?.startsOn ?? "2000-01-01")))
    .orderBy(asc(calendarEntries.startsOn));
  return { entries, canEdit: ACADEMIC.includes(ctx.role) };
}

export async function loadStructureSetup(ctx: Ctx) {
  const [levels, grades, sections, staff, rooms, streams] = await Promise.all([getLevels(ctx.schoolId), getGrades(ctx.schoolId), getSections(ctx.schoolId), getStaff(ctx.schoolId), getRooms(ctx.schoolId), getStreams(ctx.schoolId)]);
  return {
    levels: levels.map((l) => ({ id: l.id, name: l.name })),
    grades,
    sections,
    streams,
    staffOptions: options(staff, (s) => s.name),
    roomOptions: options(rooms, (r) => r.name),
    staffNames: Object.fromEntries(staff.map((s) => [s.id, s.name])),
  };
}

export async function loadSubjectsSetup(ctx: Ctx) {
  const [subjects, grades, streams, links] = await Promise.all([getSubjects(ctx.schoolId), getGrades(ctx.schoolId), getStreams(ctx.schoolId), db.select().from(gradeSubjects).where(eq(gradeSubjects.schoolId, ctx.schoolId))]);
  return {
    subjects,
    grades: grades.map((g) => ({ id: g.id, name: g.name, plusTwo: g.levelKind === "plus_two" })),
    streams,
    links: links.map((l) => ({ gradeId: l.gradeId, subjectId: l.subjectId, streamId: l.streamId, electiveGroup: l.electiveGroup })),
  };
}

export async function loadSchedule(ctx: Ctx) {
  return { periods: await getPeriods(ctx.schoolId) };
}

export async function loadMore(ctx: Ctx) {
  const [rooms, houses, leaveTypes, scale] = await Promise.all([getRooms(ctx.schoolId), getHouses(ctx.schoolId), getLeaveTypes(ctx.schoolId), getScale(ctx.schoolId)]);
  return { rooms, houses, leaveTypes, scale };
}
