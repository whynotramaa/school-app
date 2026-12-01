import "server-only";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { staff, staffLeaves, substitutions } from "@/db/schema";
import { todayIso, weekday } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { isoParam, one, type Params } from "@/server/loader";
import { getPeriods, getRooms, getSections, getStaff, getSubjects, options } from "@/server/queries";
import { loadSlots } from "@/server/timetable";

export async function loadTimetable(ctx: Ctx, q: Params) {
  const canEdit = ACADEMIC.includes(ctx.role);
  const [sections, periods, subjects, staffRows, rooms] = await Promise.all([getSections(ctx.schoolId), getPeriods(ctx.schoolId), getSubjects(ctx.schoolId), getStaff(ctx.schoolId), getRooms(ctx.schoolId)]);
  const staffId = one(q.teacher) ?? (!canEdit ? (ctx.staffId ?? undefined) : undefined);
  const sectionId = staffId ? undefined : (one(q.section) ?? sections[0]?.id);
  if (!periods.length || !sections.length) return null;
  const slots = await loadSlots(ctx.schoolId, ctx.year.id, { sectionId, staffId });
  return {
    canEdit: canEdit && !staffId,
    view: staffId ? { kind: "teacher" as const, id: staffId } : { kind: "section" as const, id: sectionId! },
    periods,
    slots,
    sectionOptions: sections.map((s) => ({ value: s.id, label: s.label })),
    staffOptions: options(staffRows, (s) => s.name),
    subjectOptions: options(subjects, (s) => s.name),
    roomOptions: options(rooms, (r) => r.name),
  };
}

export async function loadSubstitutions(ctx: Ctx, q: Params) {
  const on = isoParam(q.on) ?? todayIso();
  const day = weekday(on);
  const [periods, everyone, leaves, allSlots, existing] = await Promise.all([
    getPeriods(ctx.schoolId),
    getStaff(ctx.schoolId),
    db
      .select({ staffId: staffLeaves.staffId })
      .from(staffLeaves)
      .where(and(eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.status, "approved"), lte(staffLeaves.startsOn, on), gte(staffLeaves.endsOn, on))),
    loadSlots(ctx.schoolId, ctx.year.id, {}),
    db.select({ id: substitutions.id, slotId: substitutions.slotId, staffId: substitutions.staffId, name: staff.name }).from(substitutions).innerJoin(staff, eq(substitutions.staffId, staff.id)).where(and(eq(substitutions.schoolId, ctx.schoolId), eq(substitutions.on, on))),
  ]);
  const longLeave = await db.select({ id: staff.id }).from(staff).where(and(eq(staff.schoolId, ctx.schoolId), eq(staff.status, "on_leave")));
  const away = new Set([...leaves.map((l) => l.staffId), ...longLeave.map((s) => s.id)]);
  const todays = allSlots.filter((s) => s.weekday === day);
  const busy = new Map<string, Set<string>>();
  for (const s of todays) if (s.staffId) busy.set(s.periodId, (busy.get(s.periodId) ?? new Set()).add(s.staffId));
  const needCover = todays.filter((s) => (s.staffId && away.has(s.staffId)) || existing.some((e) => e.slotId === s.id));
  const periodOrder = new Map(periods.map((p, i) => [p.id, i]));
  return {
    on,
    awayCount: away.size,
    rows: needCover
      .sort((a, b) => periodOrder.get(a.periodId)! - periodOrder.get(b.periodId)!)
      .map((s) => {
        const period = periods.find((p) => p.id === s.periodId)!;
        const covered = existing.find((e) => e.slotId === s.id);
        return {
          slotId: s.id,
          period: period.name,
          startsAt: period.startsAt,
          subject: s.subject,
          section: `${s.grade} ${s.section}`,
          absentTeacher: s.teacher,
          cover: covered ? { id: covered.id, name: covered.name } : null,
          freeStaff: everyone.filter((p) => !away.has(p.id) && !busy.get(s.periodId)?.has(p.id)).map((p) => ({ value: p.id, label: p.name })),
        };
      }),
  };
}
