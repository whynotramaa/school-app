"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { documents, enrollments, guardians, houses, sections, streams, studentGuardians, students } from "@/db/schema";
import { RECORDS } from "@campus/core/roles";
import { checkbox, image, optionalDate, optionalInt, optionalText, optionalUuid, requiredText, uuid } from "@campus/core/zod";
import { auth } from "@/lib/auth";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { linkGuardian, normalizePhone } from "@/server/people";
import { ownedIds } from "@/server/scoped";
import { createStudentRecord } from "@/server/students";
import { saveUpload } from "@/server/uploads";

const studentFields = {
  name: requiredText("Enter the student's name"),
  nameNe: optionalText,
  gender: z.enum(["female", "male", "other"]).nullable().optional().or(z.literal("").transform(() => null)),
  dob: optionalDate,
  admissionNo: optionalText,
  bloodGroup: optionalText,
  address: optionalText,
  allergies: optionalText,
  medicalNotes: optionalText,
  joinedOn: optionalDate,
  houseId: optionalUuid,
};

const guardianFields = z.object({
  name: requiredText("Enter the guardian's name"),
  relation: requiredText("Choose a relation"),
  phone: z.preprocess((v) => v || null, z.string().trim().regex(/^[+\d\s-]{7,16}$/, "Enter a valid phone number").nullable()),
  email: z.preprocess((v) => v || null, z.email("Enter a valid email").nullable()),
  occupation: optionalText,
});

export const createStudent = action(
  RECORDS,
  z.object({
    ...studentFields,
    sectionId: uuid,
    streamId: optionalUuid,
    rollNo: optionalInt,
    guardian: guardianFields,
  }),
  async ({ sectionId, streamId, rollNo, guardian, admissionNo, ...student }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    await ownedIds(sections, ctx, [sectionId]);
    await ownedIds(streams, ctx, streamId ? [streamId] : []);
    const result = await db.transaction((tx) => createStudentRecord(tx, ctx, { student, admissionNo, sectionId, streamId, rollNo, guardian }));
    revalidatePath("/app/students");
    return result;
  },
);

export const updateStudent = action(RECORDS, z.object({ id: uuid, ...studentFields }), async ({ id, admissionNo, ...values }, ctx) => {
  await ownedIds(houses, ctx, values.houseId ? [values.houseId] : []);
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(students).where(and(eq(students.id, id), eq(students.schoolId, ctx.schoolId)));
    if (!before) throw new UserError("That student no longer exists.");
    const next = { ...values, ...(admissionNo && { admissionNo }) };
    await tx.update(students).set(next).where(eq(students.id, id));
    await audit(tx, ctx, "student", id, "update", before, next);
  });
  revalidatePath(`/app/students/${id}`);
  return null;
});

export const addGuardian = action(RECORDS, z.object({ studentId: uuid, isPrimary: checkbox, guardian: guardianFields }), async ({ studentId, isPrimary, guardian }, ctx) => {
  await ownedIds(students, ctx, [studentId]);
  const { reused } = await db.transaction(async (tx) => {
    if (isPrimary) await tx.update(studentGuardians).set({ isPrimary: false }).where(eq(studentGuardians.studentId, studentId));
    return linkGuardian(tx, ctx.schoolId, studentId, guardian, isPrimary);
  });
  revalidatePath(`/app/students/${studentId}`);
  return { reused };
});

export const updateGuardian = action(RECORDS, z.object({ id: uuid, studentId: uuid, guardian: guardianFields }), async ({ id, studentId, guardian }, ctx) => {
  await ownedIds(guardians, ctx, [id]);
  await ownedIds(students, ctx, [studentId]);
  const { relation, ...rest } = guardian;
  await db.transaction(async (tx) => {
    await tx.update(guardians).set({ ...rest, phone: normalizePhone(rest.phone), email: rest.email?.toLowerCase() ?? null }).where(eq(guardians.id, id));
    await tx.update(studentGuardians).set({ relation }).where(and(eq(studentGuardians.guardianId, id), eq(studentGuardians.studentId, studentId)));
  });
  revalidatePath(`/app/students/${studentId}`);
  return null;
});

export const unlinkGuardian = action(RECORDS, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [link] = await db.select().from(studentGuardians).where(and(eq(studentGuardians.id, id), eq(studentGuardians.schoolId, ctx.schoolId)));
  if (!link) throw new UserError("That guardian link no longer exists.");
  const count = await db.$count(studentGuardians, eq(studentGuardians.studentId, link.studentId));
  if (count <= 1) throw new UserError("Every student needs at least one guardian. Add another one first.");
  await db.delete(studentGuardians).where(eq(studentGuardians.id, id));
  revalidatePath(`/app/students/${link.studentId}`);
  return null;
});

export const changeSection = action(
  RECORDS,
  z.object({ studentId: uuid, sectionId: uuid, streamId: optionalUuid, rollNo: optionalInt }),
  async ({ studentId, sectionId, streamId, rollNo }, ctx) => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    await ownedIds(students, ctx, [studentId]);
    await ownedIds(sections, ctx, [sectionId]);
    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(enrollments).where(and(eq(enrollments.studentId, studentId), eq(enrollments.yearId, ctx.year.id)));
      const values = { sectionId, streamId, rollNo };
      await tx
        .insert(enrollments)
        .values({ schoolId: ctx.schoolId, yearId: ctx.year.id, studentId, ...values })
        .onConflictDoUpdate({ target: [enrollments.yearId, enrollments.studentId], set: values });
      await audit(tx, ctx, "enrollment", studentId, "section_change", before ?? null, values);
    });
    revalidatePath(`/app/students/${studentId}`);
    return null;
  },
);

export const setStudentStatus = action(
  RECORDS,
  z.object({ id: uuid, status: z.enum(["active", "transferred", "left", "alumni"]), leftOn: optionalDate, leftReason: optionalText }),
  async ({ id, status, leftOn, leftReason }, ctx) => {
    if (status !== "active" && !leftOn) throw new UserError("Pick the date the student left.");
    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(students).where(and(eq(students.id, id), eq(students.schoolId, ctx.schoolId)));
      if (!before) throw new UserError("That student no longer exists.");
      const values = status === "active" ? { status, leftOn: null, leftReason: null } : { status, leftOn, leftReason };
      await tx.update(students).set(values).where(eq(students.id, id));
      await audit(tx, ctx, "student", id, "status", { status: before.status }, values);
    });
    revalidatePath(`/app/students/${id}`);
    revalidatePath("/app/students");
    return null;
  },
);

export const uploadStudentPhoto = action(RECORDS, z.object({ id: uuid, photo: image }), async ({ id, photo }, ctx) => {
  if (!photo) throw new UserError("Choose a photo.");
  await ownedIds(students, ctx, [id]);
  const photoKey = await saveUpload(ctx, photo, "students", 600);
  await db.update(students).set({ photoKey }).where(eq(students.id, id));
  revalidatePath(`/app/students/${id}`);
  return null;
});

export const uploadStudentDocument = action(RECORDS, z.object({ studentId: uuid, name: requiredText("Name the document"), file: z.instanceof(File) }), async ({ studentId, name, file }, ctx) => {
  await ownedIds(students, ctx, [studentId]);
  const fileKey = await saveUpload(ctx, file, "documents");
  await db.insert(documents).values({ schoolId: ctx.schoolId, studentId, name, fileKey, mime: file.type, size: file.size });
  revalidatePath(`/app/students/${studentId}`);
  return null;
});

export const removeDocument = action(RECORDS, z.object({ id: uuid }), async ({ id }, ctx) => {
  const [doc] = await db.delete(documents).where(and(eq(documents.id, id), eq(documents.schoolId, ctx.schoolId))).returning({ studentId: documents.studentId });
  if (doc?.studentId) revalidatePath(`/app/students/${doc.studentId}`);
  return null;
});

export const inviteStudent = action(
  RECORDS,
  z.object({ id: uuid, email: z.preprocess((v) => String(v ?? "").trim().toLowerCase(), z.email("Enter a valid email")) }),
  async ({ id, email }, ctx) => {
    const [student] = await db.select({ userId: students.userId, name: students.name }).from(students).where(and(eq(students.id, id), eq(students.schoolId, ctx.schoolId)));
    if (!student) throw new UserError("That student no longer exists.");
    if (student.userId) throw new UserError(`${student.name} can already sign in.`);
    await db.update(students).set({ email }).where(eq(students.id, id));
    await auth.api.createInvitation({ body: { email, role: "student", organizationId: ctx.schoolId, resend: true }, headers: await headers() });
    revalidatePath(`/app/students/${id}`);
    return null;
  },
);
