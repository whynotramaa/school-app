"use server";

import { and, eq, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admissionCycles, grades, organization, streams } from "@/db/schema";
import { todayIso } from "@campus/core/bs";
import type { ActionResult } from "@campus/core/result";
import { requiredText, uuid } from "@campus/core/zod";
import { applicationFields, insertApplication, isDuplicate } from "@/server/admissions";
import { normalizePhone } from "@/server/people";
import { allow, clientIp } from "@/server/rate-limit";

const schema = z.object({ slug: requiredText(), cycleId: uuid, ...applicationFields });

const fail = (error: string, fieldErrors?: Record<string, string>): ActionResult<never> => ({ ok: false, error, fieldErrors });

export async function submitApplication(input: z.input<typeof schema>): Promise<ActionResult<{ number: number }>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return fail("Check the highlighted fields.", fieldErrors);
  }
  if (!(await allow(`apply:${await clientIp()}`, 10, 900))) return fail("Too many submissions from this network. Wait a few minutes, then try again.");
  const { slug, ...values } = parsed.data;
  const [school] = await db.select({ id: organization.id, name: organization.name }).from(organization).where(eq(organization.slug, slug));
  if (!school) return fail("This school link is not valid.");
  const today = todayIso();
  const [cycle] = await db
    .select({ intake: admissionCycles.intake })
    .from(admissionCycles)
    .where(and(eq(admissionCycles.id, values.cycleId), eq(admissionCycles.schoolId, school.id), lte(admissionCycles.opensOn, today), gte(admissionCycles.closesOn, today)));
  if (!cycle) return fail("Applications for this intake are closed.");
  if (cycle.intake === "main" && !values.gradeId) return fail("Choose a grade.", { gradeId: "Choose a grade" });
  if (cycle.intake === "plus_two" && !values.streamId) return fail("Choose a stream.", { streamId: "Choose a stream" });
  if (values.gradeId && !(await db.$count(grades, and(eq(grades.id, values.gradeId), eq(grades.schoolId, school.id))))) return fail("Choose a grade from the list.");
  if (values.streamId && !(await db.$count(streams, and(eq(streams.id, values.streamId), eq(streams.schoolId, school.id))))) return fail("Choose a stream from the list.");
  const phone = normalizePhone(values.guardianPhone) ?? values.guardianPhone;
  if (await isDuplicate(school.id, values.cycleId, values.studentName, phone)) return fail("We already have an application for this student. The school office will contact you.");
  try {
    const { number } = await db.transaction((tx) => insertApplication(tx, school.id, school.name, { ...values, guardianPhone: phone }, "applied"));
    return { ok: true, data: { number } };
  } catch (error) {
    console.error(error);
    return fail("We couldn't submit that. Try again in a moment.");
  }
}
