import type { PgTable } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { db, type Tx } from "@/db";
import * as s from "@/db/schema";
import { addDays, weekday } from "@campus/core/bs";
import { BLOOD, chance, clamp, FEMALE, int, MALE, normal, phone, pick, shuffle } from "./data";

export type Ctx = {
  org: string;
  today: string;
  userIds: Record<string, string>;
  staff: { id: string; name: string; userId: string | null; pool: string | null }[];
  sections: { id: string }[];
  students: { id: string; name: string; sectionId: string; userId: string | null; guardianUserIds: string[] }[];
  terms: { id: string; startsOn: string }[];
  assignments: { sectionId: string; subjectId: string; staffId: string }[];
  timetableSlots: { id: string; weekday: number; staffId: string | null }[];
  payments: { id: string; amount: number; studentId: string }[];
  transportAssignments: { studentId: string; pickupStopId: string | null; dropStopId: string | null }[];
  stops: { id: string; routeId: string; position: number; lat: number; lng: number }[];
  trips: { id: string; routeId: string; kind: "pickup" | "drop"; startedAt: Date | null; endedAt: Date | null }[];
};

type StaffRow = Ctx["staff"][number];
type StudentRow = Ctx["students"][number];
type Line = ["g" | "s" | "t", string];
type Script = { topic: "question" | "meeting" | "concern"; subject: string; kid: boolean; lines: Line[] };

const at = (iso: string, hhmm: string) => new Date(`${iso}T${hhmm}:00+05:45`);
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const stamp = (d: Date) => ({ createdAt: d, updatedAt: d });
const later = (d: Date, minutes: number) => new Date(d.getTime() + minutes * 60_000);
const earlier = (a: string, b: string) => (a < b ? a : b);

async function insertAll<T extends PgTable>(tx: Tx, table: T, rows: T["$inferInsert"][]) {
  for (let i = 0; i < rows.length; i += 500) await tx.insert(table).values(rows.slice(i, i + 500));
}

const SUB_REASONS = [
  "Teacher on sick leave", "Attending district training", "Family emergency", "Teacher on approved leave", "Medical appointment", "Official work at the district education office",
];

const INDICATORS = [
  "Participates in class discussion", "Completes homework on time", "Reads aloud with confidence", "Shows neat handwriting",
  "Works well in groups", "Asks questions when unsure", "Follows classroom instructions", "Takes care of school property",
];

const REFUND_REASONS = [
  "Excess payment made by mistake", "Student left the school before term end", "Duplicate payment for the same invoice",
  "Bus service discontinued for the month", "Admission withdrawn before the first day",
];

const MATHS: Script = {
  topic: "question", subject: "Help with the maths practice set", kid: false, lines: [
    ["g", "Good morning ma'am. My son cannot follow question 4 of the practice set. Could you explain the method once?"],
    ["t", "Good morning. Question 4 is a ratio problem. Ask him to write the given values in a small table first. I will go over it in class on Monday."],
    ["g", "Thank you. Is there an extra sheet for students who need more practice?"],
    ["t", "Yes, I will share a practice sheet on the class page on Friday. He can attempt it at home and bring it to me if he gets stuck."],
    ["g", "Thank you ma'am. We will make sure he does it tonight."],
  ],
};

const ENG_RESULT: Script = {
  topic: "meeting", subject: "Follow-up on the first terminal result", kid: false, lines: [
    ["g", "Namaste ma'am. We have seen the first terminal result. Could we meet to understand where he needs more support in class?"],
    ["t", "Namaste. Yes, the parent-teacher meeting next week is the best time. I will keep a slot for you. Please bring his notebook."],
    ["g", "Thank you. Is there anything he can read at home to improve?"],
    ["t", "Ask him to read one page of the library reader every night and write three new words in his diary."],
  ],
};

const BOOKS: Script = {
  topic: "question", subject: "Workbook for the science project", kid: true, lines: [
    ["s", "Sir, do we need the old science workbook for the project, or only the new one?"],
    ["t", "Only the new one. Keep the old workbook for revision. You do not need to buy it again."],
    ["s", "Okay sir. Can we submit the project on paper, or does it have to be typed?"],
    ["t", "Paper is fine. Write neatly and attach the diagrams on the sheet. Submission is on Thursday in class."],
    ["g", "Thank you sir. He will finish the diagrams this weekend."],
  ],
};

const TEASE: Script = {
  topic: "concern", subject: "Teasing during break time", kid: true, lines: [
    ["s", "Sir, some boys keep teasing me about my accent during break. I do not want to go out to the ground now."],
    ["t", "Thank you for telling me. I am sorry this is happening. I will speak with the class teacher and the boys this week."],
    ["s", "Thank you sir."],
    ["t", "Please come to the office after assembly tomorrow so we can note the details. You can tell me at any time."],
    ["g", "Namaste sir, this is his mother. Thank you for taking this seriously. Please keep us updated."],
  ],
};

const MEET_ATT: Script = {
  topic: "meeting", subject: "Request for a meeting about attendance", kid: false, lines: [
    ["g", "Good morning sir. I would like to meet you about my daughter's attendance. She missed a few days this month because of fever."],
    ["t", "Good morning. Please come on Sunday at 11 am. Bring the medical note if you have one, so we can plan her catch-up work."],
    ["g", "We will come on Sunday. Thank you for making time for us."],
    ["t", "You are welcome. We will also share the missed class notes with her before then."],
  ],
};

const BUS: Script = {
  topic: "concern", subject: "Bus reached the stop late twice this week", kid: false, lines: [
    ["g", "Good morning sir. The bus reached our stop late on Monday and Wednesday. The children were waiting in the cold for a long time."],
    ["t", "I am sorry about that. The transport team has told the driver about the road work at Tripureshwor. Please keep the child ready 15 minutes earlier."],
    ["g", "Okay sir. Please let us know if the timing changes again."],
    ["t", "We will post a notice in the app if anything changes. Thank you for telling us."],
  ],
};

const SPORTS: Script = {
  topic: "question", subject: "Sports kit for the inter-house week", kid: false, lines: [
    ["g", "Good morning. Does my son need a specific kit for the inter-house sports week, or is the usual school tracksuit enough?"],
    ["t", "The usual tracksuit and white shoes are enough. The house colour band is given by the class teacher on the first day."],
    ["g", "Thank you. What time should he reach school on the first day?"],
    ["t", "Please reach by 9:30 am for the house parade. The main gate opens at 9 am."],
  ],
};

const FORMS: { title: string; body: string; school: boolean; offset: number }[] = [
  {
    title: "Study tour to the Bhaktapur heritage walk", school: false, offset: 9,
    body: "Students will walk the Durbar Square route with their class teacher and return by 1 pm. Please tick agree or decline in the app before the closing date.",
  },
  {
    title: "Inter-house sports week participation", school: true, offset: 4,
    body: "All students take part in the house events. Students with a medical condition must tell the class teacher before the event starts.",
  },
  {
    title: "Photo use on the school website and notice board", school: true, offset: -40,
    body: "Photos may be shared on the school website and the notice board. Students will not be named in captions without your permission.",
  },
  {
    title: "After-school science lab sessions", school: false, offset: -21,
    body: "Sessions run for one hour on Tuesday and Thursday for the term. Students travel home by their usual bus or with a guardian.",
  },
  {
    title: "Field visit to the Lalitpur city museum", school: false, offset: -7,
    body: "A half-day visit with two teachers. The school bus will take the group from the main gate at 9:30 am.",
  },
];

const ALBUMS: [string, number][] = [
  ["Inter-house sports week", -62], ["Teej celebration in the courtyard", -48], ["Science fair, Grades 8 to 10", -33],
  ["Library reading week", -21], ["Morning assembly and flag day", -12], ["Field visit to the Lalitpur city museum", -5],
];

const PICKUP_RELATIONS = ["Uncle", "Aunt", "Grandfather", "Grandmother", "Neighbour"];

type PtmRow = {
  id: string; schoolId: string; staffId: string; startsAt: Date; minutes: number; studentId: string | null; bookedBy: string | null;
};

export async function extras(ctx: Ctx) {
  const { org, today, userIds } = ctx;

  const staffByUser = (userId: string) => {
    const row = ctx.staff.find((x) => x.userId === userId);
    if (!row) throw new Error(`no staff row for user ${userId}`);
    return row;
  };
  const teacher = staffByUser(userIds.teacher);
  const principal = staffByUser(userIds.principal);
  const coordinator = staffByUser(userIds.coordinator);
  const studentUser = ctx.students.find((x) => x.userId === userIds.student);
  if (!studentUser || !studentUser.guardianUserIds[0]) throw new Error("student user needs a student row and a guardian user");

  const teacherPool = ctx.staff.filter((x) => x.pool);
  const sectionsOf = (staffId: string) => new Set(ctx.assignments.filter((a) => a.staffId === staffId).map((a) => a.sectionId));
  const studentsOf = (staffId: string): StudentRow[] => {
    const sections = sectionsOf(staffId);
    return shuffle(ctx.students.filter((x) => sections.has(x.sectionId) && x.guardianUserIds.length > 0));
  };

  const pastDays = Array.from({ length: 90 }, (_, i) => addDays(today, -i)).filter((d) => weekday(d) !== 6);
  const usableSlots = ctx.timetableSlots.filter((x) => x.staffId && x.weekday !== 6);
  const subKeys = new Set<string>();
  const subs: { id: string; slotId: string; on: string; staffId: string; reason: string }[] = [];
  while (subs.length < 30) {
    const slot = pick(usableSlots);
    const on = pick(pastDays.filter((d) => weekday(d) === slot.weekday));
    if (subKeys.has(`${slot.id}:${on}`)) continue;
    subKeys.add(`${slot.id}:${on}`);
    const cover = pick(teacherPool.filter((x) => x.id !== slot.staffId));
    subs.push({ id: uuidv7(), slotId: slot.id, on, staffId: cover.id, reason: pick(SUB_REASONS) });
  }
  const substitutionRows = subs.map((x) => ({
    id: x.id, schoolId: org, slotId: x.slotId, on: x.on, staffId: x.staffId, reason: x.reason, ...stamp(at(x.on, "08:20")),
  }));

  const termNow = [...ctx.terms].filter((t) => t.startsOn <= today).sort((a, b) => a.startsOn.localeCompare(b.startsOn)).at(-1) ?? ctx.terms[0];
  const classmates = ctx.students.filter((x) => x.sectionId === studentUser.sectionId);
  const others = shuffle(ctx.students.filter((x) => x.sectionId !== studentUser.sectionId)).slice(0, 150);
  const casRows: (typeof s.casRecords.$inferInsert)[] = [];
  for (const st of [...classmates, ...others]) {
    const enteredOn = addDays(today, -int(2, 80));
    const mean = normal(2.8, 0.5);
    const subjectIds = [...new Set(ctx.assignments.filter((a) => a.sectionId === st.sectionId).map((a) => a.subjectId))];
    for (const subjectId of subjectIds) {
      for (const indicator of shuffle([...INDICATORS]).slice(0, 2)) {
        casRows.push({
          schoolId: org, termId: termNow.id, studentId: st.id, subjectId, indicator,
          rating: clamp(Math.round(normal(mean, 0.8)), 1, 4), ...stamp(at(enteredOn, "10:30")),
        });
      }
    }
  }

  const refunds = shuffle([...ctx.payments]).slice(0, 8).map((p, i) => {
    const status: "waiting" | "approved" | "rejected" = i < 3 ? "waiting" : i < 6 ? "approved" : "rejected";
    return {
      id: uuidv7(),
      payment: p,
      status,
      requestedOn: addDays(today, -int(3, 85)),
      amount: Math.min(p.amount, Math.max(100, Math.floor((p.amount * int(40, 100)) / 10_000) * 100)),
      reason: pick(REFUND_REASONS),
      requestedBy: i % 2 ? userIds.accountant : userIds.office,
      decidedBy: status === "waiting" ? null : userIds.principal,
    };
  });
  const refundRows = refunds.map((r) => ({
    id: r.id, schoolId: org, paymentId: r.payment.id, amount: r.amount, reason: r.reason, status: r.status,
    requestedBy: r.requestedBy, decidedBy: r.decidedBy, ...stamp(at(r.requestedOn, "11:00")),
  }));

  const formRows: (typeof s.consentForms.$inferInsert)[] = [];
  const responseRows: (typeof s.consentResponses.$inferInsert)[] = [];
  const formLog: { id: string; title: string; closesOn: string; createdOn: string }[] = [];
  for (const f of FORMS) {
    const id = uuidv7();
    const closesOn = addDays(today, f.offset);
    const createdOn = addDays(closesOn, -14);
    const sectionIds = shuffle(ctx.sections.map((x) => x.id)).slice(0, 3);
    const audience = f.school ? { kind: "school" as const } : { kind: "section" as const, ids: sectionIds };
    formRows.push({ id, schoolId: org, title: f.title, body: f.body, audience, closesOn, ...stamp(at(createdOn, "10:00")) });
    formLog.push({ id, title: f.title, closesOn, createdOn });
    const rate = closesOn >= today ? 0.6 : 0.92;
    const targeted = ctx.students.filter((x) => x.guardianUserIds.length > 0 && (f.school || sectionIds.includes(x.sectionId)));
    for (const st of targeted) {
      if (!chance(rate)) continue;
      const respondedOn = earlier(addDays(createdOn, int(0, 10)), today);
      responseRows.push({
        schoolId: org, formId: id, studentId: st.id, respondedBy: pick(st.guardianUserIds), agreed: chance(0.93), ...stamp(at(respondedOn, "17:00")),
      });
    }
  }

  const plans: { script: Script; staff: StaffRow; student: StudentRow }[] = [];
  studentsOf(teacher.id).slice(0, 8).forEach((st, i) => plans.push({ script: i % 2 ? ENG_RESULT : MATHS, staff: teacher, student: st }));
  [BOOKS, BOOKS, TEASE, BOOKS, TEASE].forEach((script) => plans.push({ script, staff: teacher, student: studentUser }));
  const others2 = shuffle(ctx.students.filter((x) => x.id !== studentUser.id && x.guardianUserIds.length > 0));
  [MEET_ATT, MEET_ATT, MEET_ATT, MEET_ATT, BUS, BUS, BUS, BUS, SPORTS, SPORTS, SPORTS, SPORTS].forEach((script, i) => {
    const staff = script === MEET_ATT ? principal : script === BUS || script === SPORTS ? coordinator : principal;
    plans.push({ script, staff, student: others2[i] });
  });

  const threadRows: (typeof s.threads.$inferInsert)[] = [];
  const messageRows: (typeof s.messages.$inferInsert)[] = [];
  const threadLog: { id: string; guardianUserId: string; subject: string; topic: string; opened: Date }[] = [];
  for (const plan of plans) {
    const id = uuidv7();
    const guardianUserId = plan.student.guardianUserIds[0];
    const staffUserId = plan.staff.userId as string;
    const start = addDays(today, -int(12, 85));
    const opened = at(start, hm(int(8 * 60, 16 * 60)));
    let cursor = opened;
    let last = opened;
    for (const [role, body] of plan.script.lines.slice(0, int(3, plan.script.lines.length))) {
      messageRows.push({
        schoolId: org, threadId: id, authorId: role === "g" ? guardianUserId : role === "s" ? userIds.student : staffUserId, body, ...stamp(cursor),
      });
      last = cursor;
      cursor = later(cursor, int(45, 900));
    }
    const closedAt = earlier(start, addDays(today, -40)) === start && chance(0.6) ? later(last, 90) : null;
    threadRows.push({
      id, schoolId: org, studentId: plan.student.id, guardianUserId, staffId: plan.staff.id, topic: plan.script.topic,
      subject: plan.script.subject, closedAt, ...stamp(opened),
    });
    threadLog.push({ id, guardianUserId, subject: plan.script.subject, topic: plan.script.topic, opened });
  }

  const slotsFor = (staff: StaffRow, day: string, count: number, rate: number): PtmRow[] => {
    const kids = studentsOf(staff.id);
    return Array.from({ length: count }, (_, i) => {
      const kid = kids[i];
      const book = !!kid && chance(rate);
      return {
        id: uuidv7(), schoolId: org, staffId: staff.id, startsAt: at(day, hm(600 + i * 10)), minutes: 10,
        studentId: book ? kid.id : null, bookedBy: book ? kid.guardianUserIds[0] : null,
      };
    });
  };
  const ptmRows: PtmRow[] = [
    ...slotsFor(teacher, addDays(today, -24), 10, 1),
    ...slotsFor(teacher, addDays(today, 6), 30, 0.4),
    ...teacherPool.filter((x) => x.id !== teacher.id && sectionsOf(x.id).size > 0).slice(0, 3).flatMap((x) => slotsFor(x, addDays(today, 6), 6, 0.5)),
  ];

  const albumRows = ALBUMS.map(([title, offset]) => {
    const heldOn = addDays(today, offset);
    return { id: uuidv7(), schoolId: org, title, heldOn, photos: [], ...stamp(at(heldOn, "18:00")) };
  });

  const pickupRows = shuffle([...ctx.students]).slice(0, 60).flatMap((st) => {
    const surname = st.name.split(" ").at(-1);
    return Array.from({ length: chance(0.4) ? 2 : 1 }, () => {
      const relation = pick(PICKUP_RELATIONS);
      const female = relation === "Aunt" || relation === "Grandmother";
      return {
        schoolId: org, studentId: st.id, name: `${pick(female ? FEMALE : MALE)[0]} ${surname}`, relation,
        phone: chance(0.8) ? phone() : null, photoKey: null,
      };
    });
  });

  const tripPointRows: (typeof s.tripPoints.$inferInsert)[] = [];
  const tripEventRows: (typeof s.tripEvents.$inferInsert)[] = [];
  for (const trip of ctx.trips) {
    const started = trip.startedAt;
    const ended = trip.endedAt;
    if (!started || !ended) continue;
    const route = ctx.stops.filter((x) => x.routeId === trip.routeId).sort((a, b) => a.position - b.position);
    const seq = trip.kind === "pickup" ? route : [...route].reverse();
    if (seq.length < 2) continue;
    const span = ended.getTime() - started.getTime();

    const path: { lat: number; lng: number }[] = [];
    for (let i = 0; i < seq.length - 1; i++) {
      const a = seq[i];
      const b = seq[i + 1];
      const n = int(8, 15);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        path.push({ lat: a.lat + (b.lat - a.lat) * t + normal(0, 0.00004), lng: a.lng + (b.lng - a.lng) * t + normal(0, 0.00004) });
      }
    }
    path.push({ lat: seq[seq.length - 1].lat, lng: seq[seq.length - 1].lng });
    const lastPoint = path.length - 1;
    path.forEach((p, j) => {
      tripPointRows.push({
        schoolId: org, tripId: trip.id, lat: p.lat, lng: p.lng,
        speed: j === 0 || j === lastPoint ? 0 : clamp(normal(26, 9), 3, 55),
        at: new Date(started.getTime() + (span * j) / lastPoint),
      });
    });

    const idxOf = new Map(seq.map((x, i) => [x.id, i]));
    const riders = ctx.transportAssignments.flatMap((a) => {
      const stopId = trip.kind === "pickup" ? a.pickupStopId : a.dropStopId;
      return stopId && idxOf.has(stopId) ? [{ studentId: a.studentId, stopId }] : [];
    });
    if (riders.length === 0) continue;
    tripEventRows.push({ schoolId: org, tripId: trip.id, studentId: riders[0].studentId, kind: "started", stopId: seq[0].id, at: started });
    for (const r of riders) {
      const idx = idxOf.get(r.stopId) ?? 0;
      tripEventRows.push({
        schoolId: org, tripId: trip.id, studentId: r.studentId, kind: "arrived", stopId: r.stopId,
        at: new Date(started.getTime() + (span * idx) / (seq.length - 1)),
      });
    }
    tripEventRows.push({ schoolId: org, tripId: trip.id, studentId: riders[riders.length - 1].studentId, kind: "ended", stopId: seq[seq.length - 1].id, at: ended });
  }

  const auditRows: (typeof s.auditLog.$inferInsert)[] = [];
  const record = (actorId: string | null, entity: string, entityId: string, action: string, before: unknown, after: unknown, when: Date) => {
    auditRows.push({ schoolId: org, actorId, entity, entityId, action, before, after, at: when });
  };
  const randomWhen = () => at(addDays(today, -int(0, 89)), hm(int(8 * 60, 18 * 60)));

  for (const r of refunds) {
    record(r.requestedBy, "refund", r.id, "request", null, { paymentId: r.payment.id, amount: r.amount, reason: r.reason }, at(r.requestedOn, "11:00"));
    if (r.decidedBy) record(r.decidedBy, "refund", r.id, r.status, { status: "waiting" }, { status: r.status, amount: r.amount }, at(addDays(r.requestedOn, 2), "12:00"));
  }
  for (const x of subs) record(userIds.coordinator, "substitution", x.id, "create", null, { on: x.on, staffId: x.staffId }, at(x.on, "08:20"));
  for (const f of formLog) record(userIds.principal, "consent_form", f.id, "create", null, { title: f.title, closesOn: f.closesOn }, at(f.createdOn, "10:00"));
  for (const t of threadLog) record(t.guardianUserId, "thread", t.id, "create", null, { subject: t.subject, topic: t.topic }, t.opened);
  for (const x of ptmRows) {
    if (x.bookedBy) record(x.bookedBy, "ptm_slot", x.id, "book", { studentId: null }, { studentId: x.studentId }, later(x.startsAt, -3 * 24 * 60));
  }
  for (const st of shuffle([...ctx.students]).slice(0, 40)) {
    record(userIds.office, "student", st.id, "update", { bloodGroup: null }, { bloodGroup: pick(BLOOD) }, randomWhen());
  }
  for (const st of shuffle([...teacherPool]).slice(0, 12)) {
    record(userIds.principal, "staff", st.id, "status", { status: "active" }, { status: "on_leave" }, randomWhen());
  }
  const paymentAudits = Math.max(0, 200 - auditRows.length);
  for (const p of shuffle([...ctx.payments]).slice(0, paymentAudits)) {
    record(userIds.accountant, "payment", p.id, "create", null, { amount: p.amount, studentId: p.studentId }, randomWhen());
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.substitutions, substitutionRows);
    await insertAll(tx, s.casRecords, casRows);
    await insertAll(tx, s.refunds, refundRows);
    await insertAll(tx, s.consentForms, formRows);
    await insertAll(tx, s.consentResponses, responseRows);
    await insertAll(tx, s.threads, threadRows);
    await insertAll(tx, s.messages, messageRows);
    await insertAll(tx, s.ptmSlots, ptmRows);
    await insertAll(tx, s.albums, albumRows);
    await insertAll(tx, s.pickupPersons, pickupRows);
    await insertAll(tx, s.auditLog, auditRows);
    await insertAll(tx, s.tripPoints, tripPointRows);
    await insertAll(tx, s.tripEvents, tripEventRows);
  });

  console.log(
    `${"extras".padEnd(14)}substitutions ${substitutionRows.length}, cas ${casRows.length}, refunds ${refundRows.length}, consent ${formRows.length} forms and ${responseRows.length} responses, threads ${threadRows.length} and messages ${messageRows.length}, ptm ${ptmRows.length}, albums ${albumRows.length}, pickup persons ${pickupRows.length}, audit ${auditRows.length}, trip points ${tripPointRows.length}, trip events ${tripEventRows.length}`,
  );
}
