"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { schoolProfile, staff } from "@/db/schema";
import { auth } from "@/lib/auth";
import { BS_YEAR_RANGE } from "@campus/core/bs";
import type { ActionResult } from "@campus/core/result";
import { requireSession } from "@/server/context";
import { seedSchoolDefaults } from "@/server/defaults";

const schema = z.object({
  yourName: z.string().trim().min(2, "Enter your name"),
  schoolName: z.string().trim().min(3, "Enter the school's full name"),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").min(3).max(40),
  bsYear: z.coerce.number().int().min(BS_YEAR_RANGE[0]).max(BS_YEAR_RANGE[1]),
  designation: z.string().trim().min(2, "Enter your role at the school"),
});

export async function createSchool(input: z.input<typeof schema>): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const { yourName, schoolName, slug, bsYear, designation } = parsed.data;
  const requestHeaders = await headers();

  const check = await auth.api.checkOrganizationSlug({ body: { slug }, headers: requestHeaders }).catch(() => null);
  if (!check?.status) return { ok: false, error: "That web address is taken.", fieldErrors: { slug: "Try another address" } };

  await auth.api.updateUser({ body: { name: yourName }, headers: requestHeaders });
  const school = await auth.api.createOrganization({ body: { name: schoolName, slug }, headers: requestHeaders });
  if (!school) return { ok: false, error: "We couldn't create the school. Try again." };

  await db.transaction(async (tx) => {
    await tx.insert(schoolProfile).values({ schoolId: school.id });
    await tx.insert(staff).values({ schoolId: school.id, userId: session.user.id, name: yourName, email: session.user.email, designation });
    await seedSchoolDefaults(tx, school.id, bsYear);
  });

  return { ok: true, data: null };
}
