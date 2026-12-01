import "server-only";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { cycleState } from "@campus/core/admissions";
import { todayIso } from "@campus/core/bs";
import { getCycle, listApplications, listCycles } from "@/server/admissions";
import type { Ctx } from "@/server/context";
import { getGrades, getSections, getStreams } from "@/server/queries";

const NEPAL_OFFSET_MS = 5.75 * 3_600_000;

const gradeStreamOptions = async (ctx: Ctx) => {
  const [grades, streams] = await Promise.all([getGrades(ctx.schoolId), getStreams(ctx.schoolId)]);
  return { grades: grades.map((g) => ({ value: g.id, label: g.name })), streams: streams.map((s) => ({ value: s.id, label: s.name })) };
};

async function cycleOr404(ctx: Ctx, id: string) {
  const cycle = await getCycle(ctx.schoolId, id);
  if (!cycle) notFound();
  return cycle;
}

export async function loadCycles(ctx: Ctx) {
  const today = todayIso();
  const cycles = (await listCycles(ctx.schoolId)).map((c) => ({ id: c.id, name: c.name, intake: c.intake, opensOn: c.opensOn, closesOn: c.closesOn, seats: c.seats, scholarshipSeats: c.scholarshipSeats, stages: c.stages, state: cycleState(c, today) }));
  return { cycles, slug: ctx.school.slug };
}

export async function loadCycleHeader(ctx: Ctx, id: string) {
  const c = await cycleOr404(ctx, id);
  return { id: c.id, name: c.name, intake: c.intake, opensOn: c.opensOn, closesOn: c.closesOn, seats: c.seats };
}

export async function loadPipeline(ctx: Ctx, id: string) {
  const [rows, opts] = await Promise.all([listApplications(ctx.schoolId, id), gradeStreamOptions(ctx)]);
  return { cycleId: id, rows: rows.map((r) => ({ ...r, testOn: r.testOn?.toISOString() ?? null })), ...opts };
}

export async function loadMerit(ctx: Ctx, id: string) {
  const [cycle, rows, opts] = await Promise.all([cycleOr404(ctx, id), listApplications(ctx.schoolId, id), gradeStreamOptions(ctx)]);
  return {
    cycleId: id,
    scholarshipSeats: cycle.scholarshipSeats,
    rows: rows.map(({ id, number, studentName, gradeId, gradeName, streamId, streamName, testScore, scholarship, stage }) => ({ id, number, studentName, gradeId, gradeName, streamId, streamName, testScore, scholarship, stage })),
    ...opts,
  };
}

export async function loadApplication(ctx: Ctx, id: string, appId: string) {
  const [[app], cycle, opts, sections] = await Promise.all([
    db.select().from(applications).where(and(eq(applications.id, appId), eq(applications.schoolId, ctx.schoolId), eq(applications.cycleId, id))),
    cycleOr404(ctx, id),
    gradeStreamOptions(ctx),
    getSections(ctx.schoolId),
  ]);
  if (!app) notFound();
  const local = app.testOn ? new Date(app.testOn.getTime() + NEPAL_OFFSET_MS).toISOString() : null;
  return {
    cycleName: cycle.name,
    cycleId: id,
    app: { ...app, testOn: app.testOn?.toISOString() ?? null },
    testDate: local?.slice(0, 10) ?? null,
    testTime: local?.slice(11, 16) ?? "",
    scholarshipSeats: cycle.scholarshipSeats,
    ...opts,
    sections: sections.map((s) => ({ value: s.id, label: s.label, gradeId: s.gradeId, plusTwo: s.levelKind === "plus_two" })),
  };
}
