import "server-only";
import { forbidden, notFound } from "next/navigation";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { documents, enrollments, guardians, studentGuardians, students } from "@/db/schema";
import { RECORDS } from "@campus/core/roles";
import { canSeeStudent } from "@/server/attendance";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { getHouses, getSections, getStreams } from "@/server/queries";

export async function loadStudent(ctx: Ctx, id: string) {
  const [student] = await db.select().from(students).where(and(eq(students.id, id), eq(students.schoolId, ctx.schoolId)));
  if (!student) notFound();
  if (ctx.role !== "accountant" && !(await canSeeStudent(ctx, id))) forbidden();

  const [enrollment, links, docs, sections, streams, houses] = await Promise.all([
    ctx.year ? db.select().from(enrollments).where(and(eq(enrollments.studentId, id), eq(enrollments.yearId, ctx.year.id))).then((r) => r[0] ?? null) : null,
    db
      .select({ linkId: studentGuardians.id, relation: studentGuardians.relation, isPrimary: studentGuardians.isPrimary, guardian: guardians })
      .from(studentGuardians)
      .innerJoin(guardians, eq(studentGuardians.guardianId, guardians.id))
      .where(eq(studentGuardians.studentId, id))
      .orderBy(asc(studentGuardians.isPrimary)),
    db.select().from(documents).where(eq(documents.studentId, id)),
    getSections(ctx.schoolId),
    getStreams(ctx.schoolId),
    getHouses(ctx.schoolId),
  ]);

  const guardianIds = links.map((l) => l.guardian.id);
  const siblings = guardianIds.length
    ? await db
        .selectDistinct({ id: students.id, name: students.name })
        .from(studentGuardians)
        .innerJoin(students, eq(studentGuardians.studentId, students.id))
        .where(and(inArray(studentGuardians.guardianId, guardianIds), ne(students.id, id)))
    : [];

  const [photoUrl, docUrls] = await Promise.all([fileUrl(student.photoKey), Promise.all(docs.map((d) => fileUrl(d.fileKey)))]);
  const section = sections.find((s) => s.id === enrollment?.sectionId);

  return {
    canEdit: RECORDS.includes(ctx.role),
    student,
    photoUrl,
    enrollment: enrollment && { sectionId: enrollment.sectionId, streamId: enrollment.streamId, rollNo: enrollment.rollNo },
    sectionLabel: section?.label ?? null,
    guardians: links.map((l) => ({ linkId: l.linkId, relation: l.relation, isPrimary: l.isPrimary, ...l.guardian })),
    siblings,
    documents: docs.map((d, i) => ({ id: d.id, name: d.name, size: d.size, url: docUrls[i]! })),
    sections: sections.map((s) => ({ value: s.id, label: s.label, plusTwo: s.levelKind === "plus_two" })),
    streams: streams.map((s) => ({ value: s.id, label: s.name })),
    houses: houses.map((h) => ({ value: h.id, label: h.name })),
  };
}
