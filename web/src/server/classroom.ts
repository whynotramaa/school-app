import "server-only";
import { forbidden } from "next/navigation";
import { and, asc, count, desc, eq, gte, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { classMessages, classPosts, classVotes, enrollments, gradeSubjects, homework, staff, students, subjects, teachingAssignments } from "@/db/schema";
import { addDays, todayIso } from "@campus/core/bs";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { fileUrl } from "@/server/files";
import { teachingSubjects } from "@/server/homework";
import { getSections } from "@/server/queries";

async function ownSection(ctx: Ctx) {
  if (!ctx.studentId) return null;
  const [row] = await db.select({ sectionId: enrollments.sectionId }).from(enrollments).where(and(eq(enrollments.studentId, ctx.studentId), eq(enrollments.yearId, ctx.year.id)));
  return row?.sectionId ?? null;
}

export async function classAccess(ctx: Ctx, sectionId: string) {
  if (ctx.role === "student") {
    if ((await ownSection(ctx)) !== sectionId) forbidden();
    return { staff: false, subjects: [] as { value: string; label: string }[] };
  }
  const { subjectsBySection } = await teachingSubjects(ctx);
  const mine = subjectsBySection[sectionId];
  if (!mine && !ctx.oversees) forbidden();
  return { staff: true, subjects: mine ?? [] };
}

const withUrls = (files: { key: string; name: string }[]) => Promise.all(files.map(async (a) => ({ name: a.name, url: await fileUrl(a.key) })));

async function sectionLabel(ctx: Ctx, sectionId: string) {
  const section = (await getSections(ctx.schoolId)).find((s) => s.id === sectionId);
  if (!section) forbidden();
  return section.label;
}

export async function loadClassrooms(ctx: Ctx) {
  if (ctx.role === "student") {
    const sectionId = await ownSection(ctx);
    return { student: true as const, sectionId, classes: [] };
  }
  const { sections, subjectsBySection } = await teachingSubjects(ctx);
  const ids = sections.map((s) => s.id);
  if (!ids.length) return { student: false as const, sectionId: null, classes: [] };
  const today = todayIso();
  const [students, due, latest] = await Promise.all([
    db.select({ sectionId: enrollments.sectionId, n: count() }).from(enrollments).where(and(eq(enrollments.yearId, ctx.year.id), inArray(enrollments.sectionId, ids))).groupBy(enrollments.sectionId),
    db.select({ sectionId: homework.sectionId, n: count() }).from(homework).where(and(eq(homework.schoolId, ctx.schoolId), inArray(homework.sectionId, ids), gte(homework.dueOn, today))).groupBy(homework.sectionId),
    db.selectDistinctOn([classMessages.sectionId], { sectionId: classMessages.sectionId, body: classMessages.body, authorName: classMessages.authorName, at: classMessages.createdAt }).from(classMessages).where(and(eq(classMessages.schoolId, ctx.schoolId), inArray(classMessages.sectionId, ids))).orderBy(classMessages.sectionId, desc(classMessages.createdAt)),
  ]);
  return {
    student: false as const,
    sectionId: null,
    classes: sections.map((s) => {
      const last = latest.find((l) => l.sectionId === s.id);
      return {
        id: s.id,
        label: s.label,
        classTeacher: s.classTeacherId === ctx.staffId,
        subjects: (subjectsBySection[s.id] ?? []).map((x) => x.label),
        students: students.find((x) => x.sectionId === s.id)?.n ?? 0,
        due: due.find((x) => x.sectionId === s.id)?.n ?? 0,
        last: last ? { body: last.body, authorName: last.authorName, at: last.at.toISOString() } : null,
      };
    }),
  };
}

const tally = (options: string[], votes: { userId: string; choice: number }[], userId: string, multi: boolean) => {
  const choices = votes.filter((v) => v.userId === userId).map((v) => v.choice).sort((a, b) => a - b);
  return { options: options.map((label, i) => ({ label, votes: votes.filter((v) => v.choice === i).length })), total: new Set(votes.map((v) => v.userId)).size, choice: choices[0] ?? null, choices, multi };
};

export async function loadClass(ctx: Ctx, sectionId: string) {
  const access = await classAccess(ctx, sectionId);
  const today = todayIso();
  const [label, section] = await Promise.all([sectionLabel(ctx, sectionId), getSections(ctx.schoolId).then((all) => all.find((s) => s.id === sectionId)!)]);
  const [subjectRows, teachers, posts, work, students] = await Promise.all([
    db.select({ id: subjects.id, name: subjects.name }).from(gradeSubjects).innerJoin(subjects, eq(gradeSubjects.subjectId, subjects.id)).where(and(eq(gradeSubjects.schoolId, ctx.schoolId), eq(gradeSubjects.gradeId, section.gradeId))).orderBy(asc(subjects.name)),
    db.select({ subjectId: teachingAssignments.subjectId, name: staff.name }).from(teachingAssignments).innerJoin(staff, eq(teachingAssignments.staffId, staff.id)).where(and(eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.sectionId, sectionId))),
    db.select({ post: classPosts, subject: subjects.name }).from(classPosts).leftJoin(subjects, eq(classPosts.subjectId, subjects.id)).where(and(eq(classPosts.schoolId, ctx.schoolId), eq(classPosts.sectionId, sectionId), eq(classPosts.yearId, ctx.year.id), eq(classPosts.inChat, false))).orderBy(desc(classPosts.createdAt)).limit(60),
    db.select({ id: homework.id, title: homework.title, body: homework.body, dueOn: homework.dueOn, attachments: homework.attachments, subject: subjects.name, teacher: staff.name, createdAt: homework.createdAt }).from(homework).innerJoin(subjects, eq(homework.subjectId, subjects.id)).leftJoin(staff, eq(homework.staffId, staff.id)).where(and(eq(homework.schoolId, ctx.schoolId), eq(homework.sectionId, sectionId), gte(homework.dueOn, addDays(today, -30)))).orderBy(asc(homework.dueOn)),
    db.select({ n: count() }).from(enrollments).where(and(eq(enrollments.yearId, ctx.year.id), eq(enrollments.sectionId, sectionId))),
  ]);
  const pollIds = posts.filter((p) => p.post.kind === "poll").map((p) => p.post.id);
  const votes = pollIds.length ? await db.select({ postId: classVotes.postId, userId: classVotes.userId, choice: classVotes.choice }).from(classVotes).where(inArray(classVotes.postId, pollIds)) : [];
  return {
    id: sectionId,
    label,
    staff: access.staff,
    postSubjects: access.subjects,
    students: students[0]?.n ?? 0,
    subjects: subjectRows.map((s) => ({ id: s.id, name: s.name, teacher: teachers.find((t) => t.subjectId === s.id)?.name ?? null })),
    pending: await Promise.all(work.filter((w) => w.dueOn >= today).map(async (w) => ({ ...w, createdAt: w.createdAt.toISOString(), attachments: await withUrls(w.attachments) }))),
    past: work.filter((w) => w.dueOn < today).reverse().slice(0, 10).map((w) => ({ id: w.id, title: w.title, dueOn: w.dueOn, subject: w.subject })),
    posts: await Promise.all(
      posts.map(async ({ post, subject }) => {
        const mine = votes.filter((v) => v.postId === post.id);
        return {
          id: post.id,
          kind: post.kind,
          body: post.body,
          subject,
          authorName: post.authorName,
          at: post.createdAt.toISOString(),
          mine: post.authorId === ctx.userId,
          canRemove: post.authorId === ctx.userId || ctx.oversees,
          attachments: await withUrls(post.attachments),
          poll: post.kind === "poll" ? tally(post.options, mine, ctx.userId, post.multi) : null,
        };
      }),
    ),
  };
}

async function gradeSubjectsOf(ctx: Ctx, sectionId: string) {
  const section = (await getSections(ctx.schoolId)).find((x) => x.id === sectionId);
  if (!section) forbidden();
  const [rows, teachers] = await Promise.all([
    db.select({ id: subjects.id, name: subjects.name }).from(gradeSubjects).innerJoin(subjects, eq(gradeSubjects.subjectId, subjects.id)).where(and(eq(gradeSubjects.schoolId, ctx.schoolId), eq(gradeSubjects.gradeId, section.gradeId))).orderBy(asc(subjects.name)),
    db.select({ subjectId: teachingAssignments.subjectId, name: staff.name }).from(teachingAssignments).innerJoin(staff, eq(teachingAssignments.staffId, staff.id)).where(and(eq(teachingAssignments.yearId, ctx.year.id), eq(teachingAssignments.sectionId, sectionId))),
  ]);
  return { label: section.label, subjects: [...new Map(rows.map((r) => [r.id, r])).values()].map((r) => ({ ...r, teacher: teachers.find((t) => t.subjectId === r.id)?.name ?? null })) };
}

export async function chatTarget(ctx: Ctx, sectionId: string, subjectId: string | null) {
  const access = await classAccess(ctx, sectionId);
  const { label, subjects: list } = await gradeSubjectsOf(ctx, sectionId);
  const subject = subjectId ? list.find((x) => x.id === subjectId) : null;
  if (subjectId && !subject) forbidden();
  if (subject && access.staff && !ctx.oversees && !access.subjects.some((x) => x.value === subject.id)) forbidden();
  const canPost = !subject || !access.staff || ctx.oversees || access.subjects.some((x) => x.value === subject.id);
  return { access, label, subject, list, canPost };
}

const channelOf = (subjectId: string | null) => (subjectId ? eq(classMessages.subjectId, subjectId) : isNull(classMessages.subjectId));

export async function loadChannels(ctx: Ctx, sectionId: string) {
  const { access, label, list } = await chatTarget(ctx, sectionId, null);
  const latest = await db
    .selectDistinctOn([classMessages.subjectId], { subjectId: classMessages.subjectId, body: classMessages.body, authorName: classMessages.authorName, at: classMessages.createdAt, poll: classMessages.postId })
    .from(classMessages)
    .where(and(eq(classMessages.schoolId, ctx.schoolId), eq(classMessages.sectionId, sectionId)))
    .orderBy(classMessages.subjectId, desc(classMessages.createdAt));
  const last = (id: string | null) => {
    const m = latest.find((l) => l.subjectId === id);
    return m ? { text: m.poll ? `Poll: ${m.body}` : m.body || "Sent an attachment", authorName: m.authorName, at: m.at.toISOString() } : null;
  };
  return {
    label,
    channels: [
      { id: "class", name: "Class chat", hint: `Everyone in ${label}`, mineToTeach: false, last: last(null) },
      ...list.filter((x) => !access.staff || ctx.oversees || access.subjects.some((y) => y.value === x.id)).map((x) => ({ id: x.id, name: x.name, hint: x.teacher ? `With ${x.teacher}` : "No teacher assigned", mineToTeach: access.subjects.some((y) => y.value === x.id), last: last(x.id) })),
    ],
  };
}

export async function loadChat(ctx: Ctx, sectionId: string, channel?: string) {
  const subjectId = channel && channel !== "class" ? channel : null;
  const { label, subject, canPost } = await chatTarget(ctx, sectionId, subjectId);
  const rows = await db.select().from(classMessages).where(and(eq(classMessages.schoolId, ctx.schoolId), eq(classMessages.sectionId, sectionId), channelOf(subjectId))).orderBy(desc(classMessages.createdAt)).limit(150);
  const pollIds = rows.flatMap((m) => (m.postId ? [m.postId] : []));
  const [polls, votes] = pollIds.length
    ? await Promise.all([
        db.select({ id: classPosts.id, options: classPosts.options, multi: classPosts.multi }).from(classPosts).where(inArray(classPosts.id, pollIds)),
        db.select({ postId: classVotes.postId, userId: classVotes.userId, choice: classVotes.choice }).from(classVotes).where(inArray(classVotes.postId, pollIds)),
      ])
    : [[], []];
  const authors = [...new Set(rows.flatMap((m) => (m.userId ? [m.userId] : [])))];
  const [staffGenders, studentGenders] = authors.length
    ? await Promise.all([
        db.select({ userId: staff.userId, gender: staff.gender }).from(staff).where(and(eq(staff.schoolId, ctx.schoolId), inArray(staff.userId, authors))),
        db.select({ userId: students.userId, gender: students.gender }).from(students).where(and(eq(students.schoolId, ctx.schoolId), inArray(students.userId, authors))),
      ])
    : [[], []];
  const genderOf = new Map([...staffGenders, ...studentGenders].flatMap((r) => (r.userId ? [[r.userId, r.gender] as const] : [])));
  const messages = await Promise.all(
    rows.reverse().map(async (m) => {
      const poll = m.postId ? polls.find((p) => p.id === m.postId) : undefined;
      const mine = votes.filter((v) => v.postId === m.postId);
      return {
        id: m.id,
        body: m.body,
        authorId: m.userId,
        authorName: m.authorName,
        authorGender: (m.userId && genderOf.get(m.userId)) || null,
        fromStaff: m.fromStaff,
        mine: m.userId === ctx.userId,
        at: m.createdAt.toISOString(),
        attachments: await Promise.all(m.attachments.map(async (a) => ({ name: a.name, image: a.type.startsWith("image/"), url: await fileUrl(a.key) }))),
        poll: poll ? { postId: poll.id, ...tally(poll.options, mine, ctx.userId, poll.multi) } : null,
      };
    }),
  );
  return { label, channel: { id: subjectId ?? "class", name: subject?.name ?? "Class chat", teacher: subject?.teacher ?? null }, canPost, messages };
}
