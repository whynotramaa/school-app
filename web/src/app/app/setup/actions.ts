"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicYears, calendarEntries, grades, gradingScales, houses, leaveTypes, levels, organization, periods, rooms, schoolProfile, sections, staff, streams, subjects, terms, gradeSubjects } from "@/db/schema";
import { BS_YEAR_RANGE, bsMonthEnd, bsMonthStart } from "@campus/core/bs";
import { ACADEMIC, LEADERS } from "@campus/core/roles";
import { checkbox, image, isoDate, optionalInt, optionalText, optionalUuid, requiredText, time, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";
import { saveUpload } from "@/server/uploads";

const done = (path: string) => revalidatePath(`/app/setup${path}`);
const withId = <T extends z.ZodRawShape>(shape: T) => z.object({ id: z.uuid().optional().or(z.literal("").transform(() => undefined)), ...shape });
const byId = z.object({ id: uuid });

export const saveProfile = action(
  LEADERS,
  z.object({
    name: requiredText("Enter the school name"),
    tagline: optionalText,
    address: optionalText,
    phone: optionalText,
    email: z.preprocess((v) => v || null, z.email("Enter a valid email").nullable()),
    website: optionalText,
    panNo: optionalText,
    establishedBs: optionalInt,
    brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #349dff"),
    logo: image,
    signature: image,
  }),
  async ({ name, logo, signature, ...profile }, ctx) => {
    const logoKey = logo ? await saveUpload(ctx, logo, "branding", 512) : undefined;
    const principalSignatureKey = signature ? await saveUpload(ctx, signature, "branding", 600) : undefined;
    await db.transaction(async (tx) => {
      await tx.update(organization).set({ name, ...(logoKey && { logo: logoKey }) }).where(eq(organization.id, ctx.schoolId));
      const values = { ...profile, ...(logoKey && { logoKey }), ...(principalSignatureKey && { principalSignatureKey }) };
      await tx.insert(schoolProfile).values({ schoolId: ctx.schoolId, ...values }).onConflictDoUpdate({ target: schoolProfile.schoolId, set: values });
    });
    revalidatePath("/app", "layout");
    return null;
  },
);

export const saveYear = action(
  LEADERS,
  withId({ bsYear: z.coerce.number().int().min(BS_YEAR_RANGE[0]).max(BS_YEAR_RANGE[1]) }),
  async ({ id, bsYear }, ctx) => {
    await saveScoped(academicYears, ctx, id, { bsYear, startsOn: bsMonthStart(bsYear, 1), endsOn: bsMonthEnd(bsYear, 12) });
    done("/years");
    return null;
  },
);

export const makeYearCurrent = action(LEADERS, byId, async ({ id }, ctx) => {
  await ownedIds(academicYears, ctx, [id]);
  await db.transaction(async (tx) => {
    await tx.update(academicYears).set({ isCurrent: false }).where(and(eq(academicYears.schoolId, ctx.schoolId), ne(academicYears.id, id)));
    await tx.update(academicYears).set({ isCurrent: true }).where(eq(academicYears.id, id));
  });
  revalidatePath("/app", "layout");
  return null;
});

export const saveTerm = action(
  ACADEMIC,
  withId({ yearId: uuid, name: requiredText("Name the term"), startsOn: isoDate, endsOn: isoDate, position: z.coerce.number().int().min(1) }),
  async ({ id, ...values }, ctx) => {
    if (values.endsOn < values.startsOn) throw new UserError("The term has to end after it starts.");
    await ownedIds(academicYears, ctx, [values.yearId]);
    await saveScoped(terms, ctx, id, values);
    done("/years");
    return null;
  },
);

export const removeTerm = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(terms, ctx, id);
  done("/years");
  return null;
});

export const saveCalendarEntry = action(
  ACADEMIC,
  withId({ kind: z.enum(["holiday", "event", "exam"]), title: requiredText("Add a title"), startsOn: isoDate, endsOn: isoDate, notes: optionalText }),
  async ({ id, ...values }, ctx) => {
    if (values.endsOn < values.startsOn) throw new UserError("The end date has to be on or after the start date.");
    await saveScoped(calendarEntries, ctx, id, values);
    done("/calendar");
    return null;
  },
);

export const removeCalendarEntry = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(calendarEntries, ctx, id);
  done("/calendar");
  return null;
});

export const saveGrade = action(
  ACADEMIC,
  withId({ levelId: uuid, name: requiredText("Name the grade"), position: z.coerce.number().int() }),
  async ({ id, ...values }, ctx) => {
    await ownedIds(levels, ctx, [values.levelId]);
    await saveScoped(grades, ctx, id, values);
    done("/structure");
    return null;
  },
);

export const removeGrade = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(grades, ctx, id);
  done("/structure");
  return null;
});

export const saveSection = action(
  ACADEMIC,
  withId({ gradeId: uuid, name: requiredText("Name the section"), classTeacherId: optionalUuid, roomId: optionalUuid }),
  async ({ id, ...values }, ctx) => {
    await ownedIds(grades, ctx, [values.gradeId]);
    await ownedIds(staff, ctx, values.classTeacherId ? [values.classTeacherId] : []);
    await ownedIds(rooms, ctx, values.roomId ? [values.roomId] : []);
    await saveScoped(sections, ctx, id, values);
    done("/structure");
    return null;
  },
);

export const removeSection = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(sections, ctx, id);
  done("/structure");
  return null;
});

export const saveStream = action(ACADEMIC, withId({ name: requiredText("Name the stream") }), async ({ id, ...values }, ctx) => {
  await saveScoped(streams, ctx, id, values);
  done("/structure");
  return null;
});

export const removeStream = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(streams, ctx, id);
  done("/structure");
  return null;
});

export const saveSubject = action(
  ACADEMIC,
  withId({
    name: requiredText("Name the subject"),
    code: optionalText,
    creditHours: z.preprocess((v) => (v === "" ? null : v), z.coerce.number().min(0).max(20).nullable()),
    theoryFull: z.coerce.number().int().min(0).max(200),
    practicalFull: z.coerce.number().int().min(0).max(200),
  }),
  async ({ id, ...values }, ctx) => {
    if (values.theoryFull + values.practicalFull === 0) throw new UserError("Full marks can't both be zero.");
    await saveScoped(subjects, ctx, id, values);
    done("/subjects");
    return null;
  },
);

export const removeSubject = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(subjects, ctx, id);
  done("/subjects");
  return null;
});

export const setGradeSubjects = action(
  ACADEMIC,
  z.object({
    gradeId: uuid,
    streamId: optionalUuid,
    entries: z.array(z.object({ subjectId: uuid, electiveGroup: optionalText })),
  }),
  async ({ gradeId, streamId, entries }, ctx) => {
    await ownedIds(grades, ctx, [gradeId]);
    await ownedIds(subjects, ctx, entries.map((e) => e.subjectId));
    await ownedIds(streams, ctx, streamId ? [streamId] : []);
    await db.transaction(async (tx) => {
      const scope = and(eq(gradeSubjects.schoolId, ctx.schoolId), eq(gradeSubjects.gradeId, gradeId));
      await tx.delete(gradeSubjects).where(streamId ? and(scope, eq(gradeSubjects.streamId, streamId)) : scope);
      if (entries.length) await tx.insert(gradeSubjects).values(entries.map((e) => ({ schoolId: ctx.schoolId, gradeId, streamId, ...e })));
    });
    done("/subjects");
    return null;
  },
);

export const saveRoom = action(ACADEMIC, withId({ name: requiredText("Name the room"), capacity: optionalInt }), async ({ id, ...values }, ctx) => {
  await saveScoped(rooms, ctx, id, values);
  done("/more");
  return null;
});

export const removeRoom = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(rooms, ctx, id);
  done("/more");
  return null;
});

export const saveHouse = action(ACADEMIC, withId({ name: requiredText("Name the house"), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }), async ({ id, ...values }, ctx) => {
  await saveScoped(houses, ctx, id, values);
  done("/more");
  return null;
});

export const removeHouse = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(houses, ctx, id);
  done("/more");
  return null;
});

export const saveLeaveType = action(LEADERS, withId({ name: requiredText("Name the leave type"), annualDays: z.coerce.number().int().min(0).max(365) }), async ({ id, ...values }, ctx) => {
  await saveScoped(leaveTypes, ctx, id, values);
  done("/more");
  return null;
});

export const removeLeaveType = action(LEADERS, byId, async ({ id }, ctx) => {
  await removeScoped(leaveTypes, ctx, id);
  done("/more");
  return null;
});

export const savePeriod = action(
  ACADEMIC,
  withId({ name: requiredText("Name the period"), startsAt: time, endsAt: time, isBreak: checkbox, position: z.coerce.number().int().min(0) }),
  async ({ id, ...values }, ctx) => {
    if (values.endsAt <= values.startsAt) throw new UserError("The period has to end after it starts.");
    await saveScoped(periods, ctx, id, values);
    done("/schedule");
    return null;
  },
);

export const removePeriod = action(ACADEMIC, byId, async ({ id }, ctx) => {
  await removeScoped(periods, ctx, id);
  done("/schedule");
  return null;
});

export const saveGradingScale = action(
  ACADEMIC,
  z.object({
    id: uuid,
    failBelow: z.coerce.number().int().min(0).max(100),
    bands: z.array(z.object({ min: z.coerce.number().min(0).max(100), letter: requiredText(), gpa: z.coerce.number().min(0).max(4), remark: requiredText() })).min(1),
  }),
  async ({ id, failBelow, bands }, ctx) => {
    const sorted = [...bands].sort((a, b) => b.min - a.min);
    await db.update(gradingScales).set({ failBelow, bands: sorted }).where(and(eq(gradingScales.id, id), eq(gradingScales.schoolId, ctx.schoolId)));
    done("/more");
    return null;
  },
);
