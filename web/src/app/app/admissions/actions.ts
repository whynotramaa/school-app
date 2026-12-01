"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { admissionCycles, applications, grades, sections, streams } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import { STAGES, STAGE_LABEL, rankMerit, type Stage } from "@campus/core/admissions";
import { RECORDS } from "@campus/core/roles";
import { isoDate, optionalDate, optionalInt, optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { applicationFields, formatTest, insertApplication, isDuplicate, listApplications, notifyStage } from "@/server/admissions";
import { audit } from "@/server/audit";
import type { Ctx } from "@/server/context";
import { normalizePhone } from "@/server/people";
import { toXlsx } from "@/server/excel";
import { ownedIds } from "@/server/scoped";
import { createStudentRecord } from "@/server/students";

const refresh = () => revalidatePath("/app/admissions", "layout");

async function loadApplication(tx: Tx, ctx: Ctx, id: string) {
  const [row] = await tx.select().from(applications).where(and(eq(applications.id, id), eq(applications.schoolId, ctx.schoolId))).for("update");
  if (!row) throw new UserError("That application no longer exists.");
  return row;
}

type Application = Awaited<ReturnType<typeof loadApplication>>;

async function changeStage(tx: Tx, ctx: Ctx, before: Application, stage: Stage, extra: Partial<typeof applications.$inferInsert> = {}) {
  await tx.update(applications).set({ ...extra, stage }).where(eq(applications.id, before.id));
  await audit(tx, ctx, "application", before.id, "stage", { stage: before.stage }, { stage, ...extra });
  await notifyStage(tx, ctx.school.name, stage, { ...before, ...extra });
}

export const createCycle = action(
  RECORDS,
  z.object({
    intake: z.enum(["main", "plus_two"]),
    name: requiredText("Name the cycle"),
    opensOn: isoDate,
    closesOn: isoDate,
    seats: optionalInt,
    scholarshipSeats: optionalInt,
  }),
  async ({ scholarshipSeats, ...values }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    if (values.closesOn < values.opensOn) throw new UserError("The closing date comes before the opening date.");
    const [row] = await db
      .insert(admissionCycles)
      .values({ ...values, scholarshipSeats: scholarshipSeats ?? 0, schoolId: ctx.schoolId, yearId: ctx.year.id })
      .returning({ id: admissionCycles.id });
    refresh();
    return { id: row.id };
  },
);

export const addApplication = action(
  RECORDS,
  z.object({ cycleId: uuid, stage: z.enum(["enquiry", "applied"]), ...applicationFields }),
  async ({ cycleId, stage, ...values }, ctx) => {
    await ownedIds(admissionCycles, ctx, [cycleId]);
    await ownedIds(grades, ctx, values.gradeId ? [values.gradeId] : []);
    await ownedIds(streams, ctx, values.streamId ? [values.streamId] : []);
    const phone = normalizePhone(values.guardianPhone) ?? values.guardianPhone;
    if (await isDuplicate(ctx.schoolId, cycleId, values.studentName, phone)) throw new UserError("This student already has an application in this cycle.");
    const result = await db.transaction((tx) => insertApplication(tx, ctx.schoolId, ctx.school.name, { ...values, cycleId, guardianPhone: phone }, stage));
    refresh();
    return result;
  },
);

export const moveStage = action(RECORDS, z.object({ id: uuid, stage: z.enum(STAGES) }), async ({ id, stage }, ctx) => {
  if (stage === "admitted") throw new UserError("Use Admit to place the student in a section.");
  await db.transaction(async (tx) => {
    const before = await loadApplication(tx, ctx, id);
    if (before.stage === "admitted") throw new UserError("This applicant is already admitted.");
    if (before.stage === stage) return;
    await changeStage(tx, ctx, before, stage);
  });
  refresh();
  return null;
});

export const saveApplication = action(RECORDS, z.object({ id: uuid, notes: z.string().trim().nullable().optional().transform((v) => v || null), ...applicationFields }), async ({ id, ...values }, ctx) => {
  await ownedIds(grades, ctx, values.gradeId ? [values.gradeId] : []);
  await ownedIds(streams, ctx, values.streamId ? [values.streamId] : []);
  await db.transaction(async (tx) => {
    const before = await loadApplication(tx, ctx, id);
    const next = { ...values, guardianPhone: normalizePhone(values.guardianPhone) ?? values.guardianPhone };
    await tx.update(applications).set(next).where(eq(applications.id, id));
    await audit(tx, ctx, "application", id, "update", before, next);
  });
  refresh();
  return null;
});

const optionalScore = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().min(0, "Can't be negative").max(999.99, "Too high").nullable());

export const saveTest = action(
  RECORDS,
  z.object({ id: uuid, testDate: optionalDate, testTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")), testScore: optionalScore }),
  async ({ id, testDate, testTime, testScore }, ctx) => {
    await db.transaction(async (tx) => {
      const before = await loadApplication(tx, ctx, id);
      if (before.stage === "admitted" || before.stage === "declined") throw new UserError("Reopen the application before changing the test.");
      const testOn = testDate ? new Date(`${testDate}T${testTime || "09:00"}:00+05:45`) : before.testOn;
      const rescheduled = !!testDate && testOn?.getTime() !== before.testOn?.getTime();
      const early = before.stage === "enquiry" || before.stage === "applied";
      const scored = testScore !== null && testScore !== before.testScore;
      const stage: Stage = scored && (early || before.stage === "test_scheduled") ? "result" : rescheduled && early ? "test_scheduled" : before.stage;
      const extra = { testOn, testScore: testScore ?? before.testScore };
      if (stage !== before.stage || (rescheduled && stage === "test_scheduled")) await changeStage(tx, ctx, before, stage, extra);
      else {
        await tx.update(applications).set(extra).where(eq(applications.id, id));
        await audit(tx, ctx, "application", id, "test", { testOn: before.testOn, testScore: before.testScore }, extra);
      }
    });
    refresh();
    return null;
  },
);

export const setScholarship = action(RECORDS, z.object({ id: uuid, scholarship: z.boolean() }), async ({ id, scholarship }, ctx) => {
  await db.transaction(async (tx) => {
    const before = await loadApplication(tx, ctx, id);
    if (scholarship && !before.scholarship) {
      const [cycle] = await tx.select().from(admissionCycles).where(eq(admissionCycles.id, before.cycleId)).for("update");
      const used = await tx.$count(applications, and(eq(applications.cycleId, before.cycleId), eq(applications.scholarship, true), ne(applications.id, id)));
      if (used >= cycle.scholarshipSeats) throw new UserError(`All ${cycle.scholarshipSeats} scholarship seats in this cycle are taken.`);
    }
    await tx.update(applications).set({ scholarship }).where(eq(applications.id, id));
    await audit(tx, ctx, "application", id, "scholarship", { scholarship: before.scholarship }, { scholarship });
  });
  refresh();
  return null;
});

export const admitApplication = action(
  RECORDS,
  z.object({ id: uuid, sectionId: uuid, streamId: optionalUuid, rollNo: optionalInt }),
  async ({ id, sectionId, streamId, rollNo }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    await ownedIds(sections, ctx, [sectionId]);
    await ownedIds(streams, ctx, streamId ? [streamId] : []);
    const result = await db.transaction(async (tx) => {
      const app = await loadApplication(tx, ctx, id);
      if (app.stage === "admitted" || app.studentId) throw new UserError("This applicant is already admitted.");
      if (app.stage === "declined") throw new UserError("Move the application out of declined before admitting.");
      const student = await createStudentRecord(tx, ctx, {
        student: { name: app.studentName, gender: app.gender, dob: app.dob, address: app.address, joinedOn: todayIso() },
        sectionId,
        streamId: streamId ?? app.streamId,
        rollNo,
        guardian: { name: app.guardianName, relation: "Guardian", phone: app.guardianPhone, email: app.guardianEmail },
      });
      await changeStage(tx, ctx, app, "admitted", { studentId: student.id });
      return student;
    });
    revalidatePath("/app/students");
    refresh();
    return { studentId: result.id };
  },
);

export const exportApplications = action(RECORDS, z.object({ cycleId: uuid }), async ({ cycleId }, ctx) => {
  const rows = await listApplications(ctx.schoolId, cycleId);
  return toXlsx(
    "Applications",
    [
      { header: "No.", value: (r: (typeof rows)[number]) => r.number, width: 8 },
      { header: "Student", value: (r) => r.studentName, width: 28 },
      { header: "Gender", value: (r) => r.gender },
      { header: "Grade", value: (r) => r.gradeName },
      { header: "Stream", value: (r) => r.streamName },
      { header: "Guardian", value: (r) => r.guardianName, width: 26 },
      { header: "Phone", value: (r) => r.guardianPhone },
      { header: "Email", value: (r) => r.guardianEmail, width: 28 },
      { header: "Stage", value: (r) => STAGE_LABEL[r.stage] },
      { header: "Test", value: (r) => formatTest(r.testOn), width: 22 },
      { header: "Score", value: (r) => r.testScore },
      { header: "Scholarship", value: (r) => (r.scholarship ? "Yes" : "") },
    ],
    rows,
  );
});

export const exportMerit = action(RECORDS, z.object({ cycleId: uuid, gradeId: optionalUuid, streamId: optionalUuid }), async ({ cycleId, gradeId, streamId }, ctx) => {
  const [cycle] = await db.select({ scholarshipSeats: admissionCycles.scholarshipSeats }).from(admissionCycles).where(and(eq(admissionCycles.id, cycleId), eq(admissionCycles.schoolId, ctx.schoolId)));
  if (!cycle) throw new UserError("That cycle no longer exists.");
  const all = await listApplications(ctx.schoolId, cycleId);
  const ranked = rankMerit(all.filter((r) => (!gradeId || r.gradeId === gradeId) && (!streamId || r.streamId === streamId)));
  return toXlsx(
    "Merit list",
    [
      { header: "Rank", value: (r: (typeof ranked)[number]) => r.rank, width: 8 },
      { header: "No.", value: (r) => r.number, width: 8 },
      { header: "Student", value: (r) => r.studentName, width: 28 },
      { header: "Grade", value: (r) => r.gradeName },
      { header: "Stream", value: (r) => r.streamName },
      { header: "Score", value: (r) => r.testScore },
      { header: "Scholarship seat", value: (r) => (r.rank <= cycle.scholarshipSeats ? "Yes" : "") },
      { header: "Stage", value: (r) => STAGE_LABEL[r.stage] },
    ],
    ranked,
  );
});
