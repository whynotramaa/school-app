"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { leaveTypes, staff, staffLeaves, studentLeaves, students, user } from "@/db/schema";
import { emailLayout, escapeHtml } from "@/lib/email";
import { formatBs } from "@campus/core/bs";
import { LEADERS, STAFF_ROLES, TEACHING } from "@campus/core/roles";
import { image, isoDate, requiredText, uuid } from "@campus/core/zod";
import { action, UserError } from "@/server/action";
import { audit } from "@/server/audit";
import { schoolDays } from "@/server/calendar";
import { enqueue } from "@/server/jobs";
import { canSeeStudent } from "@/server/attendance";
import { toXlsx } from "@/server/excel";
import { ownedIds } from "@/server/scoped";
import { canDecideForStudent, listStudentLeaves } from "@/server/leave";
import { saveUpload } from "@/server/uploads";

const range = { startsOn: isoDate, endsOn: isoDate, reason: requiredText("Add a reason") };
const decision = z.object({ id: uuid, status: z.enum(["approved", "rejected"]) });

export const requestLeave = action(STAFF_ROLES, z.object({ typeId: uuid, ...range }), async ({ typeId, startsOn, endsOn, reason }, ctx) => {
  if (!ctx.staffId) throw new UserError("Your account isn't linked to a staff profile yet. Ask the office to add you.");
  if (endsOn < startsOn) throw new UserError("Leave has to end on or after the day it starts.");
  await ownedIds(leaveTypes, ctx, [typeId]);
  const days = (await schoolDays(ctx.schoolId, startsOn, endsOn)).length;
  if (!days) throw new UserError("Those dates are all holidays or Saturdays.");
  await db.insert(staffLeaves).values({ schoolId: ctx.schoolId, staffId: ctx.staffId, typeId, startsOn, endsOn, days, reason });
  revalidatePath("/app/leave");
  return { days };
});

export const cancelLeave = action(STAFF_ROLES, z.object({ id: uuid }), async ({ id }, ctx) => {
  const deleted = await db
    .delete(staffLeaves)
    .where(and(eq(staffLeaves.id, id), eq(staffLeaves.schoolId, ctx.schoolId), eq(staffLeaves.staffId, ctx.staffId ?? ""), eq(staffLeaves.status, "waiting")))
    .returning({ id: staffLeaves.id });
  if (!deleted.length) throw new UserError("Only requests still waiting for a decision can be cancelled.");
  revalidatePath("/app/leave");
  return null;
});

export const decideStaffLeave = action(LEADERS, decision, async ({ id, status }, ctx) => {
  const [leave] = await db
    .select({ leave: staffLeaves, name: staff.name, email: staff.email })
    .from(staffLeaves)
    .innerJoin(staff, eq(staffLeaves.staffId, staff.id))
    .where(and(eq(staffLeaves.id, id), eq(staffLeaves.schoolId, ctx.schoolId)));
  if (!leave) throw new UserError("That request no longer exists.");
  if (leave.leave.staffId === ctx.staffId) throw new UserError("Someone else has to decide your own leave.");
  if (leave.leave.status !== "waiting") throw new UserError("This request has already been decided.");
  await db.transaction(async (tx) => {
    await tx.update(staffLeaves).set({ status, decidedBy: ctx.userId, decidedAt: new Date() }).where(eq(staffLeaves.id, id));
    await audit(tx, ctx, "staff_leave", id, status, { status: leave.leave.status }, { status });
    if (leave.email) {
      await enqueue(tx, "email", {
        to: leave.email,
        subject: `Leave ${status}: ${formatBs(leave.leave.startsOn)}`,
        html: emailLayout(`Your leave was ${status}`, `<p>${escapeHtml(formatBs(leave.leave.startsOn))} to ${escapeHtml(formatBs(leave.leave.endsOn))}, ${leave.leave.days} day${leave.leave.days === 1 ? "" : "s"}.</p>`),
      });
    }
  });
  revalidatePath("/app/leave");
  return null;
});

export const recordStudentLeave = action([...TEACHING, "office", "student"], z.object({ studentId: uuid, ...range, attachment: image }), async ({ studentId, attachment, ...values }, ctx) => {
  if (values.endsOn < values.startsOn) throw new UserError("Leave has to end on or after the day it starts.");
  await ownedIds(students, ctx, [studentId]);
  if (!(await canSeeStudent(ctx, studentId))) throw new UserError("You can only record leave for students in your own sections.");
  const attachmentKey = attachment ? await saveUpload(ctx, attachment, "leave") : null;
  const approve = await canDecideForStudent(ctx, studentId);
  await db.insert(studentLeaves).values({
    schoolId: ctx.schoolId,
    studentId,
    ...values,
    attachmentKey,
    requestedBy: ctx.userId,
    ...(approve && { status: "approved" as const, decidedBy: ctx.userId, decidedAt: new Date() }),
  });
  revalidatePath("/app/leave");
  return { approved: approve };
});

export const decideStudentLeave = action(TEACHING, decision, async ({ id, status }, ctx) => {
  const [leave] = await db.select().from(studentLeaves).where(and(eq(studentLeaves.id, id), eq(studentLeaves.schoolId, ctx.schoolId)));
  if (!leave) throw new UserError("That request no longer exists.");
  if (leave.status !== "waiting") throw new UserError("This request has already been decided.");
  if (!(await canDecideForStudent(ctx, leave.studentId))) throw new UserError("Only the class teacher or school leaders can decide this request.");
  await db.transaction(async (tx) => {
    await tx.update(studentLeaves).set({ status, decidedBy: ctx.userId, decidedAt: new Date() }).where(eq(studentLeaves.id, id));
    await audit(tx, ctx, "student_leave", id, status, { status: leave.status }, { status });
    const [requester] = leave.requestedBy ? await tx.select({ email: user.email }).from(user).where(eq(user.id, leave.requestedBy)) : [];
    if (requester && leave.requestedBy !== ctx.userId) {
      await enqueue(tx, "email", {
        to: requester.email,
        subject: `Leave request ${status}`,
        html: emailLayout(`Leave request ${status}`, `<p>${escapeHtml(formatBs(leave.startsOn))} to ${escapeHtml(formatBs(leave.endsOn))}.</p>`),
      });
    }
  });
  revalidatePath("/app/leave");
  return null;
});

const STATUS_LABEL = { waiting: "Waiting", approved: "Approved", rejected: "Declined" } as const;

export const exportStaffLeaves = action(LEADERS, z.undefined(), async (_, ctx) => {
  const rows = await db
    .select({ name: staff.name, type: leaveTypes.name, startsOn: staffLeaves.startsOn, endsOn: staffLeaves.endsOn, days: staffLeaves.days, reason: staffLeaves.reason, status: staffLeaves.status })
    .from(staffLeaves)
    .innerJoin(staff, eq(staffLeaves.staffId, staff.id))
    .innerJoin(leaveTypes, eq(staffLeaves.typeId, leaveTypes.id))
    .where(eq(staffLeaves.schoolId, ctx.schoolId))
    .orderBy(desc(staffLeaves.startsOn));
  return toXlsx(
    "Staff leave",
    [
      { header: "Staff", value: (r: (typeof rows)[number]) => r.name, width: 28 },
      { header: "Type", value: (r) => r.type },
      { header: "From", value: (r) => formatBs(r.startsOn) },
      { header: "To", value: (r) => formatBs(r.endsOn) },
      { header: "Days", value: (r) => r.days },
      { header: "Reason", value: (r) => r.reason, width: 40 },
      { header: "Status", value: (r) => STATUS_LABEL[r.status] },
    ],
    rows,
  );
});

export const exportStudentLeaves = action(TEACHING.concat("office"), z.undefined(), async (_, ctx) => {
  const rows = await listStudentLeaves(ctx);
  return toXlsx(
    "Student leave",
    [
      { header: "Student", value: (r: (typeof rows)[number]) => r.name, width: 28 },
      { header: "Section", value: (r) => r.section },
      { header: "From", value: (r) => formatBs(r.startsOn) },
      { header: "To", value: (r) => formatBs(r.endsOn) },
      { header: "Reason", value: (r) => r.reason, width: 40 },
      { header: "Status", value: (r) => STATUS_LABEL[r.status] },
    ],
    rows,
  );
});
