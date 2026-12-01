"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pickupPersons, students } from "@/db/schema";
import { RECORDS } from "@campus/core/roles";
import { image, optionalText, requiredText, uuid } from "@campus/core/zod";
import { action } from "@/server/action";
import { normalizePhone } from "@/server/people";
import { ownedIds, removeScoped, saveScoped } from "@/server/scoped";
import { saveUpload } from "@/server/uploads";

export const addPickupPerson = action(
  RECORDS,
  z.object({ studentId: uuid, name: requiredText("Enter the person's name"), relation: requiredText("Enter the relation"), phone: optionalText, photo: image }),
  async ({ studentId, photo, phone, ...values }, ctx) => {
    await ownedIds(students, ctx, [studentId]);
    const photoKey = photo ? await saveUpload(ctx, photo, "pickup", 600) : null;
    await saveScoped(pickupPersons, ctx, undefined, { ...values, studentId, phone: normalizePhone(phone), photoKey });
    revalidatePath(`/app/students/${studentId}`);
    return null;
  },
);

export const removePickupPerson = action(RECORDS, z.object({ id: uuid }), async ({ id }, ctx) => {
  await removeScoped(pickupPersons, ctx, id);
  revalidatePath("/app/students");
  return null;
});
