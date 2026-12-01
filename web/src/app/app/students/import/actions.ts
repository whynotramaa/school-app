"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { enrollments, students } from "@/db/schema";
import { RECORDS } from "@campus/core/roles";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { reserveNumbers } from "@/server/counters";
import { linkGuardians } from "@/server/people";
import { getSections, getStreams } from "@/server/queries";
import { readRows, validate, type RowError } from "@/server/student-import";

const MAX_ROWS = 5000;

const chunks = <T>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

export type ImportReport = { total: number; valid: number; errors: RowError[]; imported: number };

export const importStudents = action(
  RECORDS,
  z.object({ file: z.instanceof(File), apply: z.preprocess((v) => v === "true" || v === true, z.boolean()) }),
  async ({ file, apply }, ctx): Promise<ImportReport> => {
    if (!ctx.year) throw new UserError("Set the current academic year in setup first.");
    if (!file.name.toLowerCase().endsWith(".xlsx")) throw new UserError("Upload the .xlsx template from this page.");
    const rows = await readRows(file).catch(() => {
      throw new UserError("We couldn't read that file. Save it as .xlsx and try again.");
    });
    if (!rows.length) throw new UserError("The sheet is empty. Add students below the header row.");
    if (rows.length > MAX_ROWS) throw new UserError(`Import at most ${MAX_ROWS} rows at a time.`);

    const [sections, streams, existing] = await Promise.all([
      getSections(ctx.schoolId),
      getStreams(ctx.schoolId),
      db.select({ admissionNo: students.admissionNo }).from(students).where(eq(students.schoolId, ctx.schoolId)),
    ]);
    const { parsed, errors } = validate(rows, {
      sections: new Map(sections.map((s) => [s.label.toLowerCase(), s.id])),
      streams: new Map(streams.map((s) => [s.name.toLowerCase(), s.id])),
      existingAdmissionNos: new Set(existing.map((e) => e.admissionNo)),
    });
    const report = { total: rows.length, valid: parsed.length, errors, imported: 0 };
    if (!apply || errors.length) return report;

    await db.transaction(async (tx) => {
      const needNumbers = parsed.filter((r) => !r.admissionNo).length;
      let next = needNumbers ? await reserveNumbers(tx, ctx.schoolId, "admission", needNumbers) : 0;
      const withNumbers = parsed.map((r) => ({ ...r, admissionNo: r.admissionNo ?? String(next++) }));

      for (const chunk of chunks(withNumbers, 500)) {
        const inserted = await tx
          .insert(students)
          .values(chunk.map((r) => ({ schoolId: ctx.schoolId, admissionNo: r.admissionNo, name: r.name, nameNe: r.nameNe, gender: r.gender, dob: r.dob, address: r.address, joinedOn: ctx.year.startsOn })))
          .returning({ id: students.id, admissionNo: students.admissionNo });
        const idByNo = new Map(inserted.map((s) => [s.admissionNo, s.id]));
        await tx.insert(enrollments).values(chunk.map((r) => ({ schoolId: ctx.schoolId, yearId: ctx.year.id, studentId: idByNo.get(r.admissionNo)!, sectionId: r.sectionId, streamId: r.streamId, rollNo: r.rollNo })));
        await linkGuardians(tx, ctx.schoolId, chunk.map((r) => ({ studentId: idByNo.get(r.admissionNo)!, guardian: r.guardian, isPrimary: true })));
      }
      await audit(tx, ctx, "import", ctx.year.id, "students", null, { count: parsed.length, file: file.name });
    });
    revalidatePath("/app/students");
    return { ...report, imported: parsed.length };
  },
);
