import "server-only";
import { RECORDS } from "@campus/core/roles";
import { visibleSections } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { getHouses, getSections, getStreams } from "@/server/queries";
import { listStudents } from "@/server/students";

export async function loadStudents(ctx: Ctx) {
  const [all, sections, streams, houses] = await Promise.all([listStudents(ctx.schoolId, ctx.year?.id), getSections(ctx.schoolId), getStreams(ctx.schoolId), getHouses(ctx.schoolId)]);
  const teacherSections = new Set(ctx.role === "teacher" ? (await visibleSections(ctx)).map((x) => x.id) : []);
  return {
    rows: ctx.role === "teacher" ? all.filter((r) => r.sectionId && teacherSections.has(r.sectionId)) : all,
    canEdit: RECORDS.includes(ctx.role),
    sections: sections.map((s) => ({ value: s.id, label: s.label, plusTwo: s.levelKind === "plus_two" })),
    streams: streams.map((s) => ({ value: s.id, label: s.name })),
    houses: houses.map((h) => ({ value: h.id, label: h.name })),
  };
}
