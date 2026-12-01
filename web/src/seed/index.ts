import "./shim";
import { and, asc, eq, inArray, is, like, ne, or } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { db, type Tx } from "@/db";
import * as s from "@/db/schema";
import { addDays, adToBs, BS_YEAR_RANGE, bsMonthEnd, bsToAd, formatBs as formatBsDate, todayIso, weekday } from "@campus/core/bs";
import { ROLES, ROLE_KEYS, STAFF_ROLES, type Role } from "@campus/core/roles";
import { reserveNumbers } from "@/server/counters";
import { seedSchoolDefaults } from "@/server/defaults";
import {
  BLOOD, chance, clamp, COMPLAINTS, DIARY, GATE_REASONS, GRADE_SIZES, HOMEWORK, HOUSES, int, LOCALITIES, MALE, FEMALE, normal, OCCUPATIONS,
  type Pair, phone, pick, PLANS, POOL_OF, POOL_SIZES, POOL_TITLE, RELATIONS_PICKUP, ROUTES, SUBJECTS, SUPPORT_STAFF, shuffle, SURNAMES, surnameOf,
  VISIT_PURPOSES, rand, type Plan,
} from "./data";
import { extras, type Ctx } from "./extras";

const SLUG = process.env.SEED_SCHOOL ?? "octate";
let ORG = "";
let OWNER = "";
const CUR = adToBs(todayIso()).year;
const PAST = CUR - 1;
const DOMAIN = "demo.campus.np";

const bs = (year: number, month: number, day: number) => bsToAd({ year, month, day });
const at = (iso: string, time: string) => new Date(`${iso}T${time}:00+05:45`);
const log = (area: string, detail: string) => console.log(`${area.padEnd(14)}${detail}`);
const rupees = (n: number) => n * 100;
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const real = todayIso();
const TODAY = real >= bs(CUR, 5, 5) && real <= bsMonthEnd(CUR, 12) ? real : bs(CUR, 5, 10);
const NOW_MONTH = adToBs(TODAY).month;
const YEAR_START = bs(CUR, 1, 1);

async function insertAll<T extends PgTable>(tx: Tx, table: T, rows: T["$inferInsert"][]) {
  for (let i = 0; i < rows.length; i += 500) await tx.insert(table).values(rows.slice(i, i + 500));
}

const ROLE_PEOPLE: Record<Role, string> = {
  owner: "Prakash Shrestha",
  principal: "Sunita Adhikari",
  coordinator: "Rajan Karki",
  accountant: "Binita Maharjan",
  office: "Sarita Dangol",
  teacher: "Suman Thapa",
  transport: "Kiran Tamang",
  driver: "Dil Bahadur Gurung",
  student: "Aarav Shrestha",
};
const userId = (role: string) => (role === "owner" ? OWNER : `demo-${role}`);
const REAL_LOGINS: Partial<Record<Role, string>> = {
  office: "rama.240000+office@gmail.com",
  teacher: "hire.ramaa+teacher@gmail.com",
  student: "hire.ramaa+student@gmail.com",
  driver: "hire.ramaa+driver@gmail.com",
  accountant: "hire.ramaa@gmail.com",
};
const emailOf = (role: string) => REAL_LOGINS[role as Role] ?? `${role}@${DOMAIN}`;
const KEEP = new Set<unknown>([s.schoolProfile, s.files]);
const scoped = (Object.values(s) as unknown[]).filter((v) => is(v, PgTable) && "schoolId" in v && !KEEP.has(v)) as (PgTable & { schoolId: never })[];

async function wipe() {
  const [org] = await db.select({ id: s.organization.id }).from(s.organization).where(eq(s.organization.slug, SLUG));
  if (!org) throw new Error(`No school with slug ${SLUG}`);
  ORG = org.id;
  const [owner] = await db.select({ userId: s.member.userId }).from(s.member).where(and(eq(s.member.organizationId, ORG), eq(s.member.role, "owner")));
  OWNER = owner.userId;
  let left = scoped;
  while (left.length) {
    const failed: typeof left = [];
    for (const table of left) await db.delete(table).where(eq(table.schoolId as never, ORG)).catch(() => failed.push(table));
    if (failed.length === left.length) throw new Error("Could not clear school tables");
    left = failed;
  }
  await db.transaction(async (tx) => {
    await tx.delete(s.member).where(and(eq(s.member.organizationId, ORG), ne(s.member.userId, OWNER)));
    await tx.delete(s.user).where(or(like(s.user.id, "demo-%"), inArray(s.user.email, Object.values(REAL_LOGINS))));
  });
}

type Staff = { id: string; name: string; pool: string | null; userId: string | null };

function personName(gender: "male" | "female", surname: Pair) {
  const first = pick(gender === "male" ? MALE : FEMALE);
  return { en: `${first[0]} ${surname[0]}`, ne: `${first[1]} ${surname[1]}`, first: first[0] };
}

async function school() {
  const created = new Date("2026-01-01T00:00:00Z");
  await db.transaction(async (tx) => {
    const others = ROLE_KEYS.filter((role) => role !== "owner");
    await tx.insert(s.user).values(others.map((role) => ({ id: userId(role), name: ROLE_PEOPLE[role], email: emailOf(role), emailVerified: true })));
    await tx.insert(s.member).values(others.map((role) => ({ id: `demo-member-${role}`, organizationId: ORG, userId: userId(role), role, createdAt: created })));
    const [owner] = await tx.select({ name: s.user.name }).from(s.user).where(eq(s.user.id, OWNER));
    ROLE_PEOPLE.owner = owner.name || ROLE_PEOPLE.owner;
    await tx.insert(s.schoolProfile).values({
      schoolId: ORG,
      tagline: "Learning with the mountains in view",
      address: "Jawalakhel, Lalitpur 44700",
      phone: "01-5521234",
      email: "info@everestheights.edu.np",
      website: "https://everestheights.edu.np",
      panNo: "301245678",
      brandColor: "#349dff",
      establishedBs: 2052,
    }).onConflictDoNothing();
    await seedSchoolDefaults(tx, ORG, CUR);
    const [current] = await tx.select().from(s.academicYears).where(eq(s.academicYears.schoolId, ORG));
    const [past] = await tx
      .insert(s.academicYears)
      .values({ schoolId: ORG, bsYear: PAST, startsOn: bs(PAST, 1, 1), endsOn: bsMonthEnd(PAST, 12), isCurrent: false })
      .returning();
    const termRows = [PAST, CUR].flatMap((year) => {
      const yearId = year === PAST ? past.id : current.id;
      return ["First term", "Second term", "Third term"].map((name, i) => ({
        schoolId: ORG, yearId, name, position: i + 1, startsOn: bs(year, i * 4 + 1, 1), endsOn: bsMonthEnd(year, i * 4 + 4),
      }));
    });
    await insertAll(tx, s.terms, termRows);
  });
  log("school", "organization, 7 role users, profile, years, terms");
}

const HOLIDAYS: [string, number, number, number, number][] = [
  ["Nawa Barsa", 1, 1, 1, 1], ["Loktantra Diwas", 1, 11, 1, 11], ["Buddha Jayanti", 1, 29, 1, 29], ["Janai Purnima", 4, 15, 4, 15],
  ["Krishna Janmashtami", 4, 28, 4, 28], ["Teej", 5, 3, 5, 3], ["Dashain break", 6, 1, 6, 12], ["Tihar break", 7, 3, 7, 7],
  ["Maghe Sankranti", 10, 1, 10, 1], ["Prajatantra Diwas", 11, 7, 11, 7], ["Maha Shivaratri", 11, 20, 11, 20], ["Fagu Purnima", 12, 4, 12, 4],
];
const EXAM_WEEKS: [string, number, number, number, number][] = [
  ["First terminal exam", 4, 20, 4, 29], ["Second terminal exam", 8, 16, 8, 25], ["Final exam", 12, 5, 12, 14],
];
const EVENTS: [string, number, number, number, number][] = [
  ["Inter-house sports week", 2, 20, 2, 24], ["Parent-teacher meeting", 5, 22, 5, 22], ["Annual day", 11, 15, 11, 15],
];

const holidayDays = new Set<string>();
for (const year of [PAST, CUR]) {
  for (const [, m1, d1, m2, d2] of HOLIDAYS) for (let d = bs(year, m1, d1); d <= bs(year, m2, d2); d = addDays(d, 1)) holidayDays.add(d);
}
const isSchoolDay = (iso: string) => weekday(iso) !== 6 && !holidayDays.has(iso);
function schoolDays(from: string, to: string) {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (isSchoolDay(d)) days.push(d);
  return days;
}

async function calendar() {
  const rows: (typeof s.calendarEntries.$inferInsert)[] = [];
  for (const year of [PAST, CUR]) {
    for (const [kind, list] of [["holiday", HOLIDAYS], ["exam", EXAM_WEEKS], ["event", EVENTS]] as const) {
      for (const [title, m1, d1, m2, d2] of list) rows.push({ schoolId: ORG, kind, title, startsOn: bs(year, m1, d1), endsOn: bs(year, m2, d2) });
    }
  }
  await db.transaction((tx) => insertAll(tx, s.calendarEntries, rows));
  log("calendar", `${rows.length} entries for BS ${PAST} and ${CUR}`);
}

async function staffArea() {
  const used = new Set<string>(Object.values(ROLE_PEOPLE));
  const fresh = () => {
    for (;;) {
      const gender = chance(0.5) ? "male" : "female";
      const name = personName(gender, pick(SURNAMES));
      if (!used.has(name.en)) {
        used.add(name.en);
        return name.en;
      }
    }
  };
  const staff: Staff[] = [];
  const rows: (typeof s.staff.$inferInsert)[] = [];
  const add = (name: string, designation: string, pool: string | null, role?: Role) => {
    const id = uuidv7();
    const email = role ? emailOf(role) : `${name.toLowerCase().replaceAll(" ", ".")}@everestheights.edu.np`;
    staff.push({ id, name, pool, userId: role ? userId(role) : null });
    rows.push({
      id, schoolId: ORG, userId: role ? userId(role) : null, name, email, phone: phone(), designation,
      joinedOn: bs(int(2070, PAST), int(1, 12), int(1, 25)),
    });
  };

  add(ROLE_PEOPLE.owner, "Chairperson", null, "owner");
  add(ROLE_PEOPLE.principal, "Principal", null, "principal");
  add(ROLE_PEOPLE.coordinator, "Academic Coordinator", null, "coordinator");
  add(ROLE_PEOPLE.accountant, "Accountant", null, "accountant");
  add(ROLE_PEOPLE.office, "Front Office Officer", null, "office");
  add(ROLE_PEOPLE.transport, "Transport Manager", null, "transport");
  add(ROLE_PEOPLE.driver, "Bus Driver", null, "driver");
  for (const designation of SUPPORT_STAFF) add(fresh(), designation, null);
  for (const [pool, size] of Object.entries(POOL_SIZES)) {
    for (let i = 0; i < size; i++) {
      if (pool === "maths" && i === 0) add(ROLE_PEOPLE.teacher, "Head of Mathematics", pool, "teacher");
      else add(fresh(), i === 0 && pool !== "pre" ? `Head of Department, ${POOL_TITLE[pool]}` : POOL_TITLE[pool], pool);
    }
  }
  await db.transaction((tx) => insertAll(tx, s.staff, rows));
  log("staff", `${rows.length} staff with designations`);
  return staff;
}

type Section = { id: string; k: number; idx: number; name: string; stream: "Science" | "Management" | null; gradeId: string; size: number; teacherId: string; roomId: string };
type Slot = { section: Section };

async function structure(staff: Staff[]) {
  const yearRows = await db.select().from(s.academicYears).where(eq(s.academicYears.schoolId, ORG));
  const curYear = yearRows.find((y) => y.bsYear === CUR)!;
  const pastYear = yearRows.find((y) => y.bsYear === PAST)!;
  const gradeRows = await db.select().from(s.grades).where(eq(s.grades.schoolId, ORG)).orderBy(asc(s.grades.position));
  const streamRows = await db.select().from(s.streams).where(eq(s.streams.schoolId, ORG));
  const streamId = (name: string) => streamRows.find((x) => x.name === name)!.id;
  const periodRows = (await db.select().from(s.periods).where(eq(s.periods.schoolId, ORG)).orderBy(asc(s.periods.position))).filter((p) => !p.isBreak);

  const subjectIds = Object.fromEntries(Object.keys(SUBJECTS).map((key) => [key, uuidv7()]));
  const roomNames = [...Array.from({ length: 30 }, (_, i) => `Room ${101 + i}`), "Physics Lab", "Chemistry Lab", "Biology Lab", "Computer Lab 1", "Computer Lab 2", "Library", "Art Room", "Music Room", "Assembly Hall"];
  const rooms = roomNames.map((name) => ({ id: uuidv7(), schoolId: ORG, name, capacity: name.startsWith("Room") ? 40 : name === "Assembly Hall" ? 400 : 30 }));
  const houseRows = HOUSES.map(([name, color]) => ({ id: uuidv7(), schoolId: ORG, name, color }));

  const planFor = (k: number, stream: Section["stream"]) => (k < 3 ? PLANS.pre : k < 11 ? PLANS.primary : k < 13 ? PLANS.secondary : stream === "Science" ? PLANS.science : PLANS.management);

  const sections: Section[] = [];
  let roomNo = 0;
  gradeRows.forEach((g, k) => {
    const variants: [string, Section["stream"], number][] =
      k < 13 ? [["A", null, GRADE_SIZES[k]], ["B", null, GRADE_SIZES[k]]] : k === 13 ? [["Science", "Science", 32], ["Management", "Management", 28]] : [["Science", "Science", 30], ["Management", "Management", 26]];
    variants.forEach(([name, stream, size], idx) => {
      sections.push({ id: uuidv7(), k, idx, name, stream, gradeId: g.id, size, teacherId: "", roomId: rooms[roomNo++].id });
    });
  });

  const pools: Record<string, Staff[]> = {};
  for (const member of staff) if (member.pool) (pools[member.pool] ??= []).push(member);
  const load = new Map<string, number>();
  const forcedMaths = pools.maths[0];
  const teacherFor = (section: Section, key: string) => {
    const preIndex = sections.indexOf(section);
    if (section.k < 3) return pools.pre[preIndex];
    if (section.k === 12 && key === "OPM") return forcedMaths;
    if (section.k === 13 && section.stream === "Science" && key === "MAT2") return forcedMaths;
    const pool = pools[POOL_OF[key]];
    return pool.reduce((best, t) => ((load.get(t.id) ?? 0) < (load.get(best.id) ?? 0) ? t : best));
  };

  const busy = new Set<string>();
  const slotRows: (typeof s.timetableSlots.$inferInsert)[] = [];
  const assignRows: (typeof s.teachingAssignments.$inferInsert)[] = [];
  const taken = new Set<string>();

  for (const section of sections) {
    const items = planFor(section.k, section.stream).map((plan: Plan) => {
      const subs = plan.keys.map((key) => {
        const teacher = teacherFor(section, key);
        load.set(teacher.id, (load.get(teacher.id) ?? 0) + plan.periods);
        assignRows.push({ schoolId: ORG, yearId: curYear.id, staffId: teacher.id, sectionId: section.id, subjectId: subjectIds[key] });
        return { key, teacher };
      });
      return { plan, subs, left: plan.periods, perDay: Array<number>(6).fill(0) };
    });
    const lastAt: (typeof items)[number][] = [];
    for (let p = 0; p < periodRows.length; p++) {
      for (let d = 0; d < 6; d++) {
        const free = (item: (typeof items)[number]) => item.subs.every((x) => !busy.has(`${x.teacher.id}:${d}:${p}`));
        const order = () => items.filter((i) => i.left > 0).sort((a, b) => b.left - a.left || rand() - 0.5);
        const strict = order().find((i) => free(i) && i.perDay[d] < Math.ceil(i.plan.periods / 6) && i !== lastAt[d]);
        const loose = strict ?? order().find((i) => free(i));
        const item = loose ?? order()[0];
        const clash = !free(item);
        item.left--;
        item.perDay[d]++;
        lastAt[d] = item;
        for (const sub of item.subs) {
          if (!clash) busy.add(`${sub.teacher.id}:${d}:${p}`);
          slotRows.push({
            schoolId: ORG, yearId: curYear.id, sectionId: section.id, weekday: d, periodId: periodRows[p].id, subjectId: subjectIds[sub.key],
            staffId: clash ? null : sub.teacher.id, roomId: item.plan.group ? null : section.roomId, electiveGroup: item.plan.group ?? null,
          });
        }
      }
    }
  }

  const forcedClass = new Map<string, string>();
  forcedClass.set(sections.find((x) => x.k === 12 && x.idx === 0)!.id, forcedMaths.id);
  sections.forEach((section, i) => {
    if (section.k < 3) forcedClass.set(section.id, pools.pre[i].id);
  });
  for (const id of forcedClass.values()) taken.add(id);
  const staffByLoad = Object.values(pools).flat();
  for (const section of sections) {
    if (forcedClass.has(section.id)) {
      section.teacherId = forcedClass.get(section.id)!;
      continue;
    }
    const mine = assignRows.filter((a) => a.sectionId === section.id).map((a) => a.staffId);
    const choice = mine.find((id) => !taken.has(id)) ?? staffByLoad.find((t) => !taken.has(t.id))!.id;
    taken.add(choice);
    section.teacherId = choice;
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.rooms, rooms);
    await insertAll(tx, s.houses, houseRows);
    await insertAll(tx, s.subjects, Object.entries(SUBJECTS).map(([key, [name, theoryFull, practicalFull, creditHours]]) => ({ id: subjectIds[key], schoolId: ORG, name, code: key, theoryFull, practicalFull, creditHours })));

    const gradeSubjectRows = new Map<string, typeof s.gradeSubjects.$inferInsert>();
    for (const section of sections) {
      for (const plan of planFor(section.k, section.stream)) {
        for (const key of plan.keys) {
          const common = section.k >= 13 && ["CEN", "CNP", "SSL"].includes(key);
          const sid = section.k >= 13 && !common ? streamId(section.stream!) : null;
          gradeSubjectRows.set(`${section.gradeId}:${key}:${sid}`, { schoolId: ORG, gradeId: section.gradeId, subjectId: subjectIds[key], streamId: sid, electiveGroup: plan.group ?? null });
        }
      }
    }
    await insertAll(tx, s.gradeSubjects, [...gradeSubjectRows.values()]);

    await insertAll(tx, s.sections, sections.map((x) => ({ id: x.id, schoolId: ORG, gradeId: x.gradeId, name: x.name, classTeacherId: x.teacherId, roomId: x.roomId })));
    await insertAll(tx, s.teachingAssignments, assignRows);
    await insertAll(tx, s.timetableSlots, slotRows);
  });
  log("structure", `${sections.length} sections, ${Object.keys(SUBJECTS).length} subjects, ${assignRows.length} assignments, ${slotRows.length} timetable slots`);
  return { curYear, pastYear, gradeRows, streamRows, streamId, subjectIds, sections, houseRows, planFor, rooms, assignRows };
}

type World = Awaited<ReturnType<typeof structure>>;
type Kind = "both" | "mother" | "father" | "uncle" | "grandmother";
type Family = { id: string; surname: string; kind: Kind; tag?: string; guardianIds: string[]; kids: Student[] };
type Student = {
  id: string; enrollmentId: string; section: Section; name: string; gender: "male" | "female"; joinedOn: string; leftOn: string | null;
  status: "active" | "left"; family: Family; electives: string[]; admissionNo: string; dob: string;
};
type Guardian = { id: string; name: string; email: string | null; userId: string | null };

const ELECTIVE_WEIGHTS: Record<string, [string, number][]> = {
  optional: [["OPM", 0.6], ["CSC", 0.4]],
  "science-elective": [["BIO", 0.45], ["MAT2", 0.35], ["CSC2", 0.2]],
  "management-elective": [["BUS", 0.5], ["BMA", 0.3], ["HOM", 0.2]],
};

function weighted(list: [string, number][]) {
  let r = rand();
  for (const [key, w] of list) {
    r -= w;
    if (r <= 0) return key;
  }
  return list[0][0];
}

async function people(w: World) {
  const pool = shuffle(w.sections.flatMap((section) => Array.from({ length: section.size }, () => ({ section }))));
  const take = (k: number) => {
    const i = pool.findIndex((slot) => slot.section.k === k);
    return i < 0 ? [] : pool.splice(i, 1);
  };
  type Draft = { surname: Pair; kind: Kind; tag?: string; kids: Slot[] };
  const drafts: Draft[] = [
    { surname: surnameOf("Sharma"), kind: "both", tag: "two-grades", kids: [...take(5), ...take(9)] },
    { surname: surnameOf("Karki"), kind: "both", tag: "dues", kids: [...take(4), ...take(7)] },
    { surname: surnameOf("Basnet"), kind: "mother", tag: "single-parent", kids: take(10) },
    { surname: surnameOf("Rai"), kind: "uncle", tag: "non-parent", kids: [...take(8), ...take(11)] },
    { surname: surnameOf("Gurung"), kind: "grandmother", tag: "sms-only", kids: take(2) },
  ];
  while (pool.length) {
    const first = pool.pop()!;
    const kids = [first];
    if (chance(0.34)) {
      const i = pool.findIndex((slot) => Math.abs(slot.section.k - first.section.k) >= 1 && Math.abs(slot.section.k - first.section.k) <= 5);
      if (i >= 0) kids.push(...pool.splice(i, 1));
      if (i >= 0 && chance(0.15)) {
        const j = pool.findIndex((slot) => slot.section.k !== first.section.k && slot.section.k !== kids[1].section.k && Math.abs(slot.section.k - first.section.k) <= 6);
        if (j >= 0) kids.push(...pool.splice(j, 1));
      }
    }
    const r = rand();
    drafts.push({ surname: pick(SURNAMES), kind: r < 0.06 ? "mother" : r < 0.075 ? "father" : "both", kids });
  }

  const guardianRows: (typeof s.guardians.$inferInsert)[] = [];
  const linkRows: (typeof s.studentGuardians.$inferInsert)[] = [];
  const guardians: Guardian[] = [];
  const students: Student[] = [];
  const studentRows: (typeof s.students.$inferInsert)[] = [];
  let seq = 0;

  const makeGuardian = (family: Family, relation: string, gender: "male" | "female", surname: Pair, primary: boolean, withEmail: boolean) => {
    const name = personName(gender, surname);
    seq++;
    const email = withEmail ? `${name.first}.${surname[0]}${seq}@example.com`.toLowerCase() : null;
    const id = uuidv7();
    guardians.push({ id, name: name.en, email, userId: null });
    guardianRows.push({
      id, schoolId: ORG, name: name.en, phone: phone(), email, occupation: family.tag === "sms-only" ? "Homemaker" : pick(OCCUPATIONS),
      address: `${pick(LOCALITIES)}, Lalitpur`,
    });
    family.guardianIds.push(id);
    return { id, relation, primary };
  };

  const links: { familyId: string; guardian: ReturnType<typeof makeGuardian> }[] = [];
  const families: Family[] = [];
  for (const draft of drafts) {
    const family: Family = { id: uuidv7(), surname: draft.surname[0], kind: draft.kind, tag: draft.tag, guardianIds: [], kids: [] };
    families.push(family);
    const email = () => !draft.tag?.includes("sms") && !chance(0.06);
    if (draft.kind === "both") {
      const fatherPrimary = chance(0.65);
      links.push({ familyId: family.id, guardian: makeGuardian(family, "Father", "male", draft.surname, fatherPrimary, email()) });
      links.push({ familyId: family.id, guardian: makeGuardian(family, "Mother", "female", draft.surname, !fatherPrimary, email()) });
    } else if (draft.kind === "mother") links.push({ familyId: family.id, guardian: makeGuardian(family, "Mother", "female", draft.surname, true, email()) });
    else if (draft.kind === "father") links.push({ familyId: family.id, guardian: makeGuardian(family, "Father", "male", draft.surname, true, email()) });
    else if (draft.kind === "uncle") links.push({ familyId: family.id, guardian: makeGuardian(family, "Maternal uncle", "male", draft.surname, true, true) });
    else links.push({ familyId: family.id, guardian: makeGuardian(family, "Grandmother", "female", draft.surname, true, false) });

    for (const slot of draft.kids) {
      const gender = chance(0.5) ? "male" : "female";
      const name = personName(gender, draft.surname);
      const k = slot.section.k;
      const isNew = k === 0 || chance(k === 13 ? 0.3 : 0.07);
      const joinedOn = isNew ? bs(CUR, k === 13 ? int(2, 3) : 1, int(1, 20)) : bs(Math.max(BS_YEAR_RANGE[0], CUR - k - int(0, 1)), 1, int(1, 15));
      const mode = rand();
      const display = mode < 0.06 ? name.ne : name.en;
      const dob = new Date(Date.UTC(Number(YEAR_START.slice(0, 4)) + 1 - (3 + k) - int(0, 1), int(0, 11), int(1, 28))).toISOString().slice(0, 10);
      const id = uuidv7();
      const student: Student = { id, enrollmentId: uuidv7(), section: slot.section, name: display, gender, joinedOn, leftOn: null, status: "active", family, electives: [], admissionNo: "", dob };
      students.push(student);
      family.kids.push(student);
      studentRows.push({
        id, schoolId: ORG, admissionNo: "", name: display, nameNe: mode < 0.26 && mode >= 0.06 ? null : name.ne, gender,
        dob,
        bloodGroup: chance(0.8) ? pick(BLOOD) : null, address: `${pick(LOCALITIES)}, Lalitpur`,
        allergies: chance(0.05) ? pick(["Peanuts", "Dust", "Penicillin"]) : null, medicalNotes: chance(0.03) ? "Mild asthma, keeps an inhaler with the class teacher" : null,
        houseId: pick(w.houseRows).id, joinedOn,
      });
    }
  }

  const plain = (st: Student) => !st.family.tag && st.status === "active";
  const transferIn = students.find((x) => plain(x) && x.section.k === 8 && x.section.idx === 1)!;
  transferIn.joinedOn = bs(CUR, 3, 12);
  const gone = students.find((x) => plain(x) && x.section.k === 11)!;
  gone.status = "left";
  gone.leftOn = bs(CUR, 2, 20);
  const goneRow = studentRows[students.indexOf(gone)];
  goneRow.status = "left";
  goneRow.leftOn = gone.leftOn;
  goneRow.leftReason = "Family moved to Pokhara";
  studentRows[students.indexOf(transferIn)].joinedOn = transferIn.joinedOn;
  const appUser = students.find((x) => plain(x) && x.section.k === 10 && x !== transferIn)!;
  appUser.name = ROLE_PEOPLE.student;
  Object.assign(studentRows[students.indexOf(appUser)], { name: ROLE_PEOPLE.student, userId: userId("student"), email: emailOf("student") });

  const bySection = new Map<string, Student[]>();
  for (const st of students) bySection.set(st.section.id, [...(bySection.get(st.section.id) ?? []), st]);
  const roll = new Map<string, number>();
  for (const list of bySection.values()) list.sort((a, b) => a.name.localeCompare(b.name)).forEach((st, i) => roll.set(st.id, i + 1));

  [...students].sort((a, b) => b.section.k - a.section.k || a.joinedOn.localeCompare(b.joinedOn) || a.name.localeCompare(b.name)).forEach((st, i) => {
    st.admissionNo = String(i + 1);
    studentRows[students.indexOf(st)].admissionNo = st.admissionNo;
  });

  const enrollRows: (typeof s.enrollments.$inferInsert)[] = [];
  const electiveRows: (typeof s.subjectEnrollments.$inferInsert)[] = [];
  const sectionAt = (k: number, idx: number) => w.sections.find((x) => x.k === k && x.idx === idx)!;
  const unusual = students.find((x) => x.section.k === 14 && x.section.stream === "Science" && x.status === "active")!;
  for (const st of students) {
    const sec = st.section;
    const streamId = sec.stream ? w.streamId(sec.stream) : null;
    enrollRows.push({ id: st.enrollmentId, schoolId: ORG, yearId: w.curYear.id, studentId: st.id, sectionId: sec.id, streamId, rollNo: roll.get(st.id) });
    for (const plan of w.planFor(sec.k, sec.stream)) {
      if (!plan.group) continue;
      st.electives.push(st === unusual && plan.group === "science-elective" ? "BIO" : weighted(ELECTIVE_WEIGHTS[plan.group]));
      if (st === unusual && plan.group === "science-elective") st.electives.push("MAT2");
    }
    if (st.joinedOn < YEAR_START && sec.k >= 1) {
      const prev = sec.k === 13 ? sectionAt(12, int(0, 1)) : sectionAt(sec.k - 1, sec.idx);
      enrollRows.push({ schoolId: ORG, yearId: w.pastYear.id, studentId: st.id, sectionId: prev.id, streamId: prev.stream ? w.streamId(prev.stream) : null, rollNo: roll.get(st.id) });
    }
    for (const key of st.electives) electiveRows.push({ schoolId: ORG, enrollmentId: st.enrollmentId, subjectId: w.subjectIds[key] });
  }

  const userRows: (typeof s.user.$inferInsert)[] = [];
  guardians.filter((g) => g.email).slice(0, 40).forEach((g, i) => {
    g.userId = `demo-guardian-${i + 1}`;
    userRows.push({ id: g.userId, name: g.name, email: g.email!, emailVerified: true });
    guardianRows.find((row) => row.id === g.id)!.userId = g.userId;
  });

  for (const { familyId, guardian } of links) {
    const family = families.find((f) => f.id === familyId)!;
    for (const kid of family.kids) linkRows.push({ schoolId: ORG, studentId: kid.id, guardianId: guardian.id, relation: guardian.relation, isPrimary: guardian.primary });
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.user, userRows);
    await insertAll(tx, s.students, studentRows);
    await insertAll(tx, s.guardians, guardianRows);
    await insertAll(tx, s.studentGuardians, linkRows);
    await insertAll(tx, s.enrollments, enrollRows);
    await insertAll(tx, s.subjectEnrollments, electiveRows);
    await reserveNumbers(tx, ORG, "admission", students.length);
  });
  log("people", `${students.length} students, ${guardians.length} guardians in ${families.length} families, ${enrollRows.length} enrollments`);
  return { students, families, guardians };
}

type People = Awaited<ReturnType<typeof people>>;

async function transport(w: World, p: People) {
  const busRows = ROUTES.map((r) => ({ id: uuidv7(), schoolId: ORG, number: r.bus[0], plate: r.bus[1], capacity: 40, driverName: r.bus[2], driverPhone: phone(), helperName: personName("male", pick(SURNAMES)).en }));
  const routeRows = ROUTES.map((r, i) => ({ id: uuidv7(), schoolId: ORG, name: r.name, busId: busRows[i].id, monthlyFee: r.fee }));
  const stopRows = ROUTES.flatMap((r, i) =>
    r.stops.map(([name, lat, lng], position) => {
      const pickup = 6 * 60 + 5 + position * 9;
      const drop = 15 * 60 + 50 + position * 9;
      return { id: uuidv7(), schoolId: ORG, routeId: routeRows[i].id, name, lat, lng, position, pickupAt: hm(pickup), dropAt: hm(drop) };
    }),
  );

  const assignRows: (typeof s.transportAssignments.$inferInsert)[] = [];
  const riders = new Map<string, { name: string; fee: number }>();
  let noStop = false;
  let split = false;
  for (const family of p.families) {
    const kids = family.kids.filter((k) => k.status === "active");
    if (!kids.length || !chance(0.3)) continue;
    const r = int(0, ROUTES.length - 1);
    const stops = stopRows.filter((x) => x.routeId === routeRows[r].id);
    const stop = pick(stops);
    for (const kid of kids) {
      let pickup: string | null = stop.id;
      let drop: string | null = stop.id;
      if (!noStop && !family.tag && kids.length === 1) {
        noStop = true;
        pickup = null;
        drop = null;
      } else if (!split && !family.tag && kid.section.k > 3) {
        split = true;
        pickup = stops[0].id;
        drop = stops[stops.length - 2].id;
      }
      assignRows.push({ schoolId: ORG, yearId: w.curYear.id, studentId: kid.id, pickupStopId: pickup, dropStopId: drop });
      if (pickup || drop) riders.set(kid.id, { name: routeRows[r].name, fee: routeRows[r].monthlyFee });
    }
  }

  const days = schoolDays(addDays(TODAY, -21), addDays(TODAY, -1)).slice(-10);
  const tripRows: (typeof s.trips.$inferInsert)[] = [];
  for (const route of routeRows) {
    for (const day of days) {
      for (const kind of ["pickup", "drop"] as const) {
        const late = chance(0.15) ? int(3, 14) : 0;
        const start = kind === "pickup" ? "06:05" : "15:50";
        const startedAt = new Date(at(day, start).getTime() + late * 60_000);
        tripRows.push({ schoolId: ORG, routeId: route.id, kind, on: day, startedAt, endedAt: new Date(startedAt.getTime() + int(38, 55) * 60_000), lateMinutes: late });
      }
    }
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.buses, busRows);
    await insertAll(tx, s.routes, routeRows);
    await insertAll(tx, s.stops, stopRows);
    await insertAll(tx, s.transportAssignments, assignRows);
    await insertAll(tx, s.trips, tripRows);
  });
  log("transport", `${routeRows.length} routes, ${stopRows.length} stops, ${assignRows.length} riders, ${tripRows.length} trips`);
  return { riders, routeRows };
}

type Line = { headId: string | null; label: string; amount: number; discount: number };

async function fees(w: World, p: People, t: Awaited<ReturnType<typeof transport>>) {
  const head = (name: string, cadence: "monthly" | "annual" | "term") => ({ id: uuidv7(), schoolId: ORG, name, cadence });
  const heads = { tuition: head("Tuition", "monthly"), activity: head("Activity", "monthly"), lab: head("Lab fee", "monthly"), annual: head("Annual charge", "annual"), exam: head("Exam fee", "term") };
  const structures: { gradeId: string; streamId: string | null; headId: string; name: string; amount: number; months: number[] | null }[] = [];
  const addStructure = (gradeId: string, streamId: string | null, h: { id: string; name: string }, amount: number, months: number[] | null = null) =>
    structures.push({ gradeId, streamId, headId: h.id, name: h.name, amount: rupees(amount), months });
  w.gradeRows.forEach((g, k) => {
    if (k < 13) addStructure(g.id, null, heads.tuition, k === 0 ? 5500 : k === 1 ? 5800 : k === 2 ? 6200 : 6800 + (k - 3) * 350);
    else {
      addStructure(g.id, w.streamId("Science"), heads.tuition, 13500);
      addStructure(g.id, w.streamId("Management"), heads.tuition, 11500);
      addStructure(g.id, w.streamId("Science"), heads.lab, 1800);
    }
    if (k >= 8 && k <= 12) addStructure(g.id, null, heads.lab, 500);
    addStructure(g.id, null, heads.activity, k < 3 ? 400 : 600);
    addStructure(g.id, null, heads.annual, 6000 + k * 400, [1]);
    addStructure(g.id, null, heads.exam, 800, [4, 8, 12]);
  });

  const active = p.students;
  const concessionRows: (typeof s.concessions.$inferInsert)[] = [];
  for (const family of p.families) {
    const kids = family.kids.filter((k) => k.status === "active").sort((a, b) => b.section.k - a.section.k);
    for (const kid of kids.slice(1)) concessionRows.push({ schoolId: ORG, yearId: w.curYear.id, studentId: kid.id, headId: heads.tuition.id, kind: "percent", value: 10, reason: "Sibling discount" });
  }
  const eligible = shuffle(active.filter((x) => x.status === "active" && !x.family.tag));
  eligible.slice(0, 22).forEach((x, i) =>
    concessionRows.push({ schoolId: ORG, yearId: w.curYear.id, studentId: x.id, headId: heads.tuition.id, kind: "percent", value: [25, 50, 50, 100][i % 4], reason: i % 3 ? "Merit scholarship, entrance topper" : "Need-based scholarship", isScholarship: true }),
  );
  concessionRows.push({ schoolId: ORG, yearId: w.curYear.id, studentId: eligible[22].id, headId: heads.tuition.id, kind: "amount", value: rupees(1000), reason: "Staff child concession" });

  type Draft = { id: string; student: Student; month: number; lines: Line[]; total: number; status: "due" | "partial" | "paid"; paid: number };
  const drafts: Draft[] = [];
  const rankedStudents = [...active].sort((a, b) => Number(a.admissionNo) - Number(b.admissionNo));
  for (let month = 1; month <= NOW_MONTH; month++) {
    for (const student of rankedStudents) {
      const joined = student.joinedOn >= YEAR_START ? adToBs(student.joinedOn).month : 1;
      const ended = student.leftOn ? adToBs(student.leftOn).month : NOW_MONTH;
      if (month < joined || month > ended) continue;
      const streamId = student.section.stream ? w.streamId(student.section.stream) : null;
      const picked = new Map<string, (typeof structures)[number]>();
      for (const row of structures) {
        if (row.gradeId !== student.section.gradeId) continue;
        if (row.streamId && row.streamId !== streamId) continue;
        const cadenceMonthly = row.months === null;
        if (!cadenceMonthly && !row.months!.includes(month)) continue;
        const current = picked.get(row.headId);
        if (!current || (row.streamId && !current.streamId)) picked.set(row.headId, row);
      }
      const lines: Line[] = [...picked.values()].map((row) => ({ headId: row.headId, label: row.name, amount: row.amount, discount: 0 }));
      const bus = t.riders.get(student.id);
      if (bus) lines.push({ headId: null, label: `Transport, ${bus.name}`, amount: bus.fee, discount: 0 });
      for (const c of concessionRows.filter((x) => x.studentId === student.id)) {
        let left = c.value;
        for (const line of lines) {
          if (c.headId && c.headId !== line.headId) continue;
          if (c.kind === "percent") line.discount = Math.min(line.amount, line.discount + Math.floor((line.amount * c.value) / 100));
          else {
            const take = Math.min(left, line.amount - line.discount);
            line.discount += take;
            left -= take;
          }
        }
      }
      const total = lines.reduce((a, l) => a + l.amount - l.discount, 0);
      if (total <= 0) continue;
      const dues = student.family.tag === "dues" && month > NOW_MONTH - 3;
      const r = rand();
      const status: Draft["status"] = student.status === "left" || (!dues && (month < NOW_MONTH ? r < 0.93 : r < 0.5)) ? "paid" : !dues && month < NOW_MONTH && r < 0.96 ? "partial" : "due";
      const paid = status === "paid" ? total : status === "partial" ? Math.floor(total / 2 / 100) * 100 : 0;
      drafts.push({ id: uuidv7(), student, month, lines, total, status, paid });
    }
  }

  const invoiceRows: (typeof s.invoices.$inferInsert)[] = [];
  const lineRows: (typeof s.invoiceLines.$inferInsert)[] = [];
  const paymentDrafts: { draft: Draft; number: number; on: string }[] = [];
  await db.transaction(async (tx) => {
    const first = await reserveNumbers(tx, ORG, "invoice", drafts.length);
    drafts.forEach((d, i) => {
      const issuedOn = bs(CUR, d.month, 1);
      invoiceRows.push({
        id: d.id, schoolId: ORG, yearId: w.curYear.id, studentId: d.student.id, number: first + i, bsYear: CUR, bsMonth: d.month, issuedOn, dueOn: bs(CUR, d.month, 10),
        total: d.total, paid: d.paid, status: d.status,
      });
      for (const l of d.lines) lineRows.push({ schoolId: ORG, invoiceId: d.id, headId: l.headId, label: l.label, amount: l.amount, discount: l.discount });
      if (d.paid > 0) paymentDrafts.push({ draft: d, number: first + i, on: [addDays(issuedOn, int(1, 18)), TODAY].sort()[0] });
    });
    paymentDrafts.sort((a, b) => a.on.localeCompare(b.on) || a.number - b.number);
    const receiptFirst = await reserveNumbers(tx, ORG, "receipt", paymentDrafts.length);
    const paymentRows = paymentDrafts.map((x, i) => {
      const method = pick(["cash", "cash", "cash", "qr", "qr", "qr", "bank", "cheque"] as const);
      const reference = method === "qr" ? `QR${int(100000, 999999)}` : method === "bank" ? `BNK-${int(10000, 99999)}` : method === "cheque" ? `CHQ-${int(1000, 9999)}` : null;
      return { schoolId: ORG, invoiceId: x.draft.id, studentId: x.draft.student.id, receiptNo: receiptFirst + i, amount: x.draft.paid, method, reference, receivedOn: x.on, receivedBy: userId("accountant") };
    });
    await insertAll(tx, s.feeHeads, Object.values(heads));
    await insertAll(tx, s.feeStructures, structures.map((x) => ({ schoolId: ORG, yearId: w.curYear.id, gradeId: x.gradeId, streamId: x.streamId, headId: x.headId, amount: x.amount, months: x.months })));
    await insertAll(tx, s.concessions, concessionRows);
    await insertAll(tx, s.invoices, invoiceRows);
    await insertAll(tx, s.invoiceLines, lineRows);
    await insertAll(tx, s.payments, paymentRows);
  });
  log("fees", `${structures.length} structure rows, ${concessionRows.length} concessions, ${invoiceRows.length} invoices, ${paymentDrafts.length} receipts`);
}

const LEAVE_REASONS = ["Fever and rest advised by doctor", "Family wedding in Pokhara", "Religious ceremony at home", "Dental treatment", "Travelling to the village for a funeral", "Cousin's bratabandha"];

async function attendance(w: World, p: People, staffList: Staff[]) {
  const guardianUser = (st: Student) => p.guardians.find((g) => st.family.guardianIds.includes(g.id) && g.userId)?.userId ?? null;
  const active = p.students.filter((x) => x.status === "active");
  const leaveRows: (typeof s.studentLeaves.$inferInsert)[] = [];
  const leaveDays = new Map<string, Set<string>>();
  const leaveStudents = shuffle([...active]).slice(0, 12);
  leaveStudents.forEach((st, i) => {
    const kind = i < 6 ? "past" : i < 8 ? "future" : "waiting";
    const startsOn = kind === "past" ? addDays(TODAY, -(18 + i * 9)) : kind === "future" ? addDays(TODAY, 3) : addDays(TODAY, 1 + i - 8);
    const endsOn = addDays(startsOn, int(0, 2));
    const status = kind === "waiting" ? "waiting" : i === 5 ? "rejected" : "approved";
    leaveRows.push({
      schoolId: ORG, studentId: st.id, startsOn, endsOn, reason: LEAVE_REASONS[i % LEAVE_REASONS.length], requestedBy: guardianUser(st), status,
      decidedBy: status === "waiting" ? null : userId("coordinator"), decidedAt: status === "waiting" ? null : at(addDays(startsOn, -1), "11:00"),
    });
    if (status === "approved") for (let d = startsOn; d <= endsOn; d = addDays(d, 1)) leaveDays.set(st.id, (leaveDays.get(st.id) ?? new Set()).add(d));
  });

  const days = schoolDays(YEAR_START, addDays(TODAY, -1));
  const propensity = new Map(active.map((x) => [x.id, (() => { const r = rand(); return r < 0.7 ? 0.02 : r < 0.95 ? 0.08 : 0.25; })()]));
  const bySection = new Map<string, Student[]>();
  for (const st of p.students) bySection.set(st.section.id, [...(bySection.get(st.section.id) ?? []), st]);
  const teacherUser = new Map(staffList.map((x) => [x.id, x.userId]));
  const sessionRows: (typeof s.attendanceSessions.$inferInsert)[] = [];
  const markRows: (typeof s.attendanceMarks.$inferInsert)[] = [];
  const NOTES = ["Fever", "Family function", "Not informed", "Stomach ache"];
  for (const section of w.sections) {
    const roster = bySection.get(section.id) ?? [];
    for (const day of days) {
      const sessionId = uuidv7();
      sessionRows.push({ id: sessionId, schoolId: ORG, sectionId: section.id, on: day, takenBy: teacherUser.get(section.teacherId) ?? userId("coordinator"), submittedAt: at(day, "10:12") });
      for (const st of roster) {
        if (day < st.joinedOn || (st.leftOn && day > st.leftOn)) continue;
        const p0 = propensity.get(st.id) ?? 0.05;
        const r = rand();
        const status = leaveDays.get(st.id)?.has(day) ? "leave" : r < p0 ? "absent" : r < p0 + 0.015 ? "late" : "present";
        markRows.push({ schoolId: ORG, sessionId, studentId: st.id, status, note: status === "absent" && chance(0.25) ? pick(NOTES) : null });
      }
    }
  }

  const leaveTypes = await db.select().from(s.leaveTypes).where(eq(s.leaveTypes.schoolId, ORG));
  const staffAtt: (typeof s.staffAttendance.$inferInsert)[] = [];
  for (const day of days) {
    for (const member of staffList) {
      const r = rand();
      const status = r < 0.94 ? "present" : r < 0.97 ? "late" : r < 0.99 ? "leave" : "absent";
      const minute = 570 + (status === "late" ? int(16, 45) : int(0, 14));
      staffAtt.push({ schoolId: ORG, staffId: member.id, on: day, status, checkInAt: status === "present" || status === "late" ? hm(minute) : null });
    }
  }
  const teachers = staffList.filter((x) => x.pool);
  const leaveStaffRows: (typeof s.staffLeaves.$inferInsert)[] = Array.from({ length: 12 }, (_, i) => {
    const member = teachers[i * 4];
    const type = leaveTypes[i % 3];
    const startsOn = i < 7 ? addDays(TODAY, -(10 + i * 11)) : addDays(TODAY, 2 + i);
    const endsOn = addDays(startsOn, i % 3);
    const status = i >= 9 ? "waiting" : i === 8 ? "rejected" : "approved";
    return {
      schoolId: ORG, staffId: member.id, typeId: type.id, startsOn, endsOn, days: i % 3 + 1, status,
      reason: ["Fever", "Family function", "Visiting parents in Dhulikhel", "Dental treatment", "Training workshop", "Wedding in the family"][i % 6],
      decidedBy: status === "waiting" ? null : userId("principal"), decidedAt: status === "waiting" ? null : at(addDays(startsOn, -2), "12:00"),
    };
  });

  await db.transaction(async (tx) => {
    await insertAll(tx, s.studentLeaves, leaveRows);
    await insertAll(tx, s.attendanceSessions, sessionRows);
    await insertAll(tx, s.attendanceMarks, markRows);
    await insertAll(tx, s.staffAttendance, staffAtt);
    await insertAll(tx, s.staffLeaves, leaveStaffRows);
  });
  const present = markRows.filter((x) => x.status === "present" || x.status === "late").length;
  log("attendance", `${sessionRows.length} sessions, ${markRows.length} marks (${((present / markRows.length) * 100).toFixed(1)}% present), ${staffAtt.length} staff days, ${leaveRows.length + leaveStaffRows.length} leave requests`);
}

async function examArea(w: World, p: People) {
  const [scale] = await db.select().from(s.gradingScales).where(eq(s.gradingScales.schoolId, ORG));
  const terms = await db.select().from(s.terms).where(eq(s.terms.yearId, w.curYear.id));
  const first = terms.find((x) => x.position === 1)!;
  const second = terms.find((x) => x.position === 2)!;
  const examId = uuidv7();
  const published = bs(CUR, 5, 3);
  const days = schoolDays(bs(CUR, 4, 20), bs(CUR, 4, 29));

  const subjectRows = new Map<string, typeof s.examSubjects.$inferInsert & { id: string; key: string }>();
  w.sections.forEach((section) => {
    for (const plan of w.planFor(section.k, section.stream)) {
      for (const key of plan.keys) {
        const mapKey = `${section.gradeId}:${key}`;
        if (subjectRows.has(mapKey)) continue;
        const [, theory, practical] = SUBJECTS[key];
        subjectRows.set(mapKey, { id: uuidv7(), key, schoolId: ORG, examId, gradeId: section.gradeId, subjectId: w.subjectIds[key], theoryFull: theory, practicalFull: practical, heldOn: days[subjectRows.size % days.length], lockedAt: at(bs(CUR, 4, 31), "15:00") });
      }
    }
  });

  const markRows: (typeof s.marks.$inferInsert)[] = [];
  for (const st of p.students) {
    if (st.status === "left") continue;
    const ability = chance(0.04) ? normal(38, 8) : clamp(normal(66, 14), 24, 97);
    for (const plan of w.planFor(st.section.k, st.section.stream)) {
      for (const key of plan.keys) {
        if (plan.group && !st.electives.includes(key)) continue;
        const row = subjectRows.get(`${st.section.gradeId}:${key}`)!;
        const absent = chance(0.004);
        const theoryPct = clamp(normal(ability + (rand() - 0.5) * 8, 8), 4, 100);
        const practicalPct = clamp(normal(ability + 10, 7), 35, 100);
        markRows.push({
          schoolId: ORG, examSubjectId: row.id, studentId: st.id, absent, enteredBy: userId("coordinator"),
          theory: absent ? null : Math.round(((theoryPct / 100) * row.theoryFull) * 2) / 2,
          practical: absent || !row.practicalFull ? null : Math.round((practicalPct / 100) * (row.practicalFull as number)),
        });
      }
    }
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.exams, [
      { id: examId, schoolId: ORG, yearId: w.curYear.id, termId: first.id, scaleId: scale.id, name: `First terminal exam ${CUR}`, startsOn: bs(CUR, 4, 20), endsOn: bs(CUR, 4, 29), status: "published" as const, publishAt: at(published, "09:00") },
      { schoolId: ORG, yearId: w.curYear.id, termId: second.id, scaleId: scale.id, name: `Second terminal exam ${CUR}`, startsOn: bs(CUR, 8, 16), endsOn: bs(CUR, 8, 25), status: "draft" as const },
    ]);
    await insertAll(tx, s.examSubjects, [...subjectRows.values()].map(({ key: _key, ...row }) => row));
    await insertAll(tx, s.marks, markRows);
  });
  log("exams", `first terminal published, ${subjectRows.size} exam subjects, ${markRows.length} marks`);
}

async function communications(w: World, p: People, t: Awaited<ReturnType<typeof transport>>, staffList: Staff[]) {
  const levelRows = await db.select().from(s.levels).where(eq(s.levels.schoolId, ORG));
  const plusTwo = levelRows.find((l) => l.kind === "plus_two")!;
  const author = userId("principal");
  const notices: { title: string; body: string; audience: typeof s.announcements.$inferInsert["audience"]; on: string; emergency?: boolean; needsAck?: boolean }[] = [
    { title: "First terminal exam routine", body: "The first terminal exam runs from 20 to 29 Shrawan. The routine is pinned in every class diary. Students must carry their admit card on every day.", audience: { kind: "school" }, on: bs(CUR, 4, 5) },
    { title: "Inter-house sports week", body: "The sports week begins on 20 Jestha. Students should wear their house colour on the first day. Parents are welcome at the closing ceremony.", audience: { kind: "school" }, on: bs(CUR, 2, 10) },
    { title: "+2 orientation week", body: "Orientation for new +2 students runs this week. Please bring the original SEE marksheet and character certificate to the office.", audience: { kind: "level", ids: [plusTwo.id] }, on: bs(CUR, 2, 8) },
    { title: "School closed tomorrow due to heavy rain", body: "Heavy rain is forecast for the valley. The school stays closed tomorrow. Online notes will be shared by class teachers.", audience: { kind: "school" }, on: bs(CUR, 3, 20), emergency: true, needsAck: true },
    { title: "Route 3 bus running late", body: "Route 3 is running about 15 minutes late because of road work at Tripureshwor. Please keep children ready at the stop.", audience: { kind: "route", ids: [t.routeRows[2].id] }, on: addDays(TODAY, -6) },
    { title: "Fee payment reminder", body: "Fees for the current month are due on the 10th. Please pay at the accounts counter or scan the QR code on the invoice.", audience: { kind: "school" }, on: addDays(TODAY, -3) },
    { title: "Staff meeting on Friday", body: "A staff meeting is scheduled on Friday at 3:30 pm in the assembly hall to review first terminal results.", audience: { kind: "staff" }, on: addDays(TODAY, -2), needsAck: true },
  ];
  const rows = notices.map((n) => ({ id: uuidv7(), schoolId: ORG, title: n.title, body: n.body, audience: n.audience, emergency: n.emergency ?? false, needsAck: n.needsAck ?? false, authorId: author, publishedAt: at(n.on, "09:30") }));
  const readers = [...STAFF_ROLES.map(userId), ...p.guardians.filter((g) => g.userId).map((g) => g.userId!)];
  const readRows: (typeof s.reads.$inferInsert)[] = [];
  rows.forEach((row, i) => {
    const staffOnly = notices[i].audience.kind === "staff";
    for (const user of readers) {
      if (staffOnly && !user.startsWith("demo-") && user !== OWNER || (staffOnly && user.startsWith("demo-guardian"))) continue;
      if (chance(0.7)) readRows.push({ schoolId: ORG, entity: "announcement", entityId: row.id, userId: user, acknowledged: row.needsAck && chance(0.7), readAt: at(notices[i].on, `${hm(600 + int(0, 400))}`) });
    }
  });

  const keyOf = new Map(Object.entries(w.subjectIds).map(([key, id]) => [id, key]));
  const pickedAssignments = shuffle([...w.assignRows]).filter((a) => w.sections.find((x) => x.id === a.sectionId)!.k >= 3).slice(0, 70);
  const homeworkRows: (typeof s.homework.$inferInsert)[] = pickedAssignments.map((a) => {
    const key = keyOf.get(a.subjectId)!;
    const [title, body] = HOMEWORK[key] ?? [`${SUBJECTS[key][0]} chapter exercise`, "Complete the chapter exercise in your notebook and revise the key terms."];
    const given = addDays(TODAY, -int(1, 12));
    return { schoolId: ORG, sectionId: a.sectionId, subjectId: a.subjectId, staffId: a.staffId, title, body, dueOn: addDays(given, int(1, 5)), createdAt: at(given, "11:00") };
  });
  const diaryRows: (typeof s.diaryNotes.$inferInsert)[] = [];
  const recent = schoolDays(addDays(TODAY, -9), addDays(TODAY, -1)).slice(-5);
  for (const section of shuffle([...w.sections]).slice(0, 10)) {
    for (const day of recent) diaryRows.push({ schoolId: ORG, sectionId: section.id, staffId: section.teacherId, on: day, body: pick(DIARY), createdAt: at(day, "15:10") });
  }
  void staffList;

  await db.transaction(async (tx) => {
    await insertAll(tx, s.announcements, rows);
    await insertAll(tx, s.reads, readRows);
    await insertAll(tx, s.homework, homeworkRows);
    await insertAll(tx, s.diaryNotes, diaryRows);
  });
  log("communication", `${rows.length} circulars, ${readRows.length} reads, ${homeworkRows.length} homework, ${diaryRows.length} diary notes`);
}

async function admissions(w: World, p: People) {
  const cycles = [
    { id: uuidv7(), intake: "main" as const, name: `Main intake ${CUR}`, opensOn: bs(PAST, 10, 1), closesOn: bs(CUR, 1, 15), seats: 120, scholarshipSeats: 6 },
    { id: uuidv7(), intake: "plus_two" as const, name: `+2 intake ${CUR}`, opensOn: bs(CUR, 4, 1), closesOn: bs(CUR, 6, 15), seats: 120, scholarshipSeats: 8 },
  ];
  const grade = (k: number) => w.gradeRows[k].id;
  const rows: (typeof s.applications.$inferInsert)[] = [];
  let number = 0;
  const guardianOf = (st: Student) => p.guardians.find((g) => g.id === st.family.guardianIds[0])!;
  const fresh = (): { studentName: string; guardianName: string; guardianPhone: string; guardianEmail: string | null; dob: string; gender: "male" | "female" } => {
    const surname = pick(SURNAMES);
    const gender = chance(0.5) ? "male" : "female";
    const child = personName(gender, surname);
    const parent = personName(chance(0.5) ? "male" : "female", surname);
    return { studentName: child.en, guardianName: parent.en, guardianPhone: phone(), guardianEmail: chance(0.7) ? `${parent.first}.${surname[0]}${++number}@example.com`.toLowerCase() : null, dob: "2022-06-15", gender };
  };

  const joiners = p.students.filter((x) => x.joinedOn >= YEAR_START && x.section.k <= 10 && x.status === "active").slice(0, 40);
  for (const st of joiners) {
    const g = p.guardians.find((x) => x.id === st.family.guardianIds[0])!;
    rows.push({
      schoolId: ORG, cycleId: cycles[0].id, number: ++number, stage: "admitted", studentName: st.name, gradeId: grade(st.section.k), guardianName: guardianOf(st).name,
      guardianPhone: "98" + int(10000000, 99999999), guardianEmail: g.email, testOn: at(bs(PAST, 11, int(1, 20)), "11:00"), testScore: Math.round(clamp(normal(68, 14), 30, 98)), studentId: st.id,
    });
  }
  const mainStages = [["declined", 5], ["offer", 4], ["result", 4], ["test_scheduled", 6], ["applied", 8], ["enquiry", 5]] as const;
  for (const [stage, count] of mainStages) {
    for (let i = 0; i < count; i++) {
      const f = fresh();
      const scored = stage === "declined" || stage === "offer" || stage === "result";
      rows.push({
        schoolId: ORG, cycleId: cycles[0].id, number: ++number, stage, ...f, gradeId: grade(int(0, 8)), previousSchool: chance(0.5) ? "Little Angels' School" : null,
        address: `${pick(LOCALITIES)}, Lalitpur`, testOn: stage === "test_scheduled" || scored ? at(addDays(TODAY, scored ? -20 : 7), "11:00") : null, testScore: scored ? Math.round(clamp(normal(60, 16), 20, 96)) : null,
      });
    }
  }
  const plusStages = [["admitted", 14], ["offer", 7], ["result", 9], ["test_scheduled", 8], ["applied", 10], ["enquiry", 4], ["declined", 3]] as const;
  for (const [stage, count] of plusStages) {
    for (let i = 0; i < count; i++) {
      const f = fresh();
      const scored = stage === "admitted" || stage === "offer" || stage === "result" || stage === "declined";
      const stream = chance(0.55) ? "Science" : "Management";
      rows.push({
        schoolId: ORG, cycleId: cycles[1].id, number: ++number, stage, ...f, dob: "2010-03-20", gradeId: grade(13), streamId: w.streamId(stream), previousSchool: pick(["Budhanilkantha School", "Gyanodaya Secondary School", "Kathmandu Model Secondary School", "St. Xavier's School"]),
        address: `${pick(LOCALITIES)}, Lalitpur`, scholarship: scored && chance(0.2), testOn: stage === "enquiry" || stage === "applied" ? null : at(addDays(TODAY, scored ? -12 : 5), "11:00"),
        testScore: scored ? Math.round(clamp(normal(66, 15), 28, 99)) : null,
      });
    }
  }

  await db.transaction(async (tx) => {
    await insertAll(tx, s.admissionCycles, cycles.map((c) => ({ ...c, schoolId: ORG, yearId: w.curYear.id })));
    await insertAll(tx, s.applications, rows);
    await reserveNumbers(tx, ORG, "application", rows.length);
  });
  log("admissions", `${cycles.length} cycles, ${rows.length} applications`);
}

async function frontOffice(w: World, p: People) {
  const active = p.students.filter((x) => x.status === "active");
  const pickRelation = () => pick(RELATIONS_PICKUP);
  const visitorRows: (typeof s.visitors.$inferInsert)[] = Array.from({ length: 24 }, () => {
    const [purpose, meeting] = pick(VISIT_PURPOSES);
    const day = addDays(TODAY, -int(0, 20));
    const inAt = at(day, hm(int(9 * 60 + 30, 15 * 60)));
    return { schoolId: ORG, name: personName(chance(0.5) ? "male" : "female", pick(SURNAMES)).en, phone: phone(), purpose, meeting, inAt, outAt: new Date(inAt.getTime() + int(15, 90) * 60_000) };
  });
  const gateRows: (typeof s.gatePasses.$inferInsert)[] = Array.from({ length: 12 }, () => {
    const st = pick(active);
    return { schoolId: ORG, studentId: st.id, reason: pick(GATE_REASONS), pickedUpBy: `${pickRelation()}, ${p.guardians.find((g) => g.id === st.family.guardianIds[0])!.name}`, issuedBy: userId("office"), createdAt: at(addDays(TODAY, -int(0, 25)), hm(int(11 * 60, 14 * 60))) };
  });
  const infirmaryRows: (typeof s.infirmaryVisits.$inferInsert)[] = Array.from({ length: 22 }, () => {
    const [complaint, action] = pick(COMPLAINTS);
    return { schoolId: ORG, studentId: pick(active).id, complaint, action, sentHome: chance(0.25), recordedBy: userId("office"), createdAt: at(addDays(TODAY, -int(0, 25)), hm(int(10 * 60, 15 * 60))) };
  });

  const nameOf = (id: string) => p.guardians.find((g) => g.id === id)?.name ?? "";
  const gone = p.students.find((x) => x.status === "left")!;
  const picks: [("character" | "transfer" | "bonafide" | "marksheet"), Student][] = [
    ["transfer", gone], ["character", pick(active.filter((x) => x.section.k === 14))], ["character", pick(active.filter((x) => x.section.k === 14))],
    ["bonafide", pick(active)], ["bonafide", pick(active)], ["marksheet", pick(active.filter((x) => x.section.k >= 11))],
  ];
  const serial = { character: 0, transfer: 0, bonafide: 0, marksheet: 0 };
  const certRows: (typeof s.certificates.$inferInsert)[] = picks.map(([kind, st]) => {
    const f = st.family;
    const body: Record<string, string> = {
      studentName: st.name, fatherName: f.kind === "both" || f.kind === "father" ? nameOf(f.guardianIds[0]) : "", motherName: f.kind === "both" ? nameOf(f.guardianIds[1]) : f.kind === "mother" ? nameOf(f.guardianIds[0]) : "",
      dobBs: formatBsDate(st.dob), dobAd: st.dob, grade: `${w.gradeRows[st.section.k].name} ${st.section.name}`, admissionNo: st.admissionNo, yearsAttended: `${st.joinedOn.slice(0, 4)} to date`, conduct: "Good",
    };
    if (kind === "transfer") Object.assign(body, { leftOnBs: formatBsDate(st.leftOn!), leavingReason: "Family relocated to another city" });
    if (kind === "bonafide") body.purpose = "Passport application";
    if (kind === "marksheet") body.examName = `First terminal exam ${CUR}`;
    return { schoolId: ORG, kind, studentId: st.id, serial: ++serial[kind], token: Array.from({ length: 32 }, () => int(0, 15).toString(16)).join(""), body, issuedBy: userId("principal"), createdAt: at(addDays(TODAY, -int(1, 30)), "12:00") };
  });

  await db.transaction(async (tx) => {
    await insertAll(tx, s.visitors, visitorRows);
    await insertAll(tx, s.gatePasses, gateRows);
    await insertAll(tx, s.infirmaryVisits, infirmaryRows);
    await insertAll(tx, s.certificates, certRows);
    for (const [kind, count] of Object.entries(serial)) if (count) await reserveNumbers(tx, ORG, `certificate:${kind}`, count);
  });
  log("front office", `${visitorRows.length} visitors, ${gateRows.length} gate passes, ${infirmaryRows.length} infirmary visits, ${certRows.length} certificates`);
}

async function extrasCtx(w: World, staffList: Staff[]): Promise<Ctx> {
  const by = <T extends PgTable>(table: T) => db.select().from(table as never).where(eq((table as never as { schoolId: never }).schoolId, ORG)) as Promise<T["$inferSelect"][]>;
  const [staffRows, studentRows, guardianRows, links, enrolls, terms, assignments, slots, payments, riders, stops, trips] = await Promise.all([
    by(s.staff), by(s.students), by(s.guardians), by(s.studentGuardians), by(s.enrollments), by(s.terms), by(s.teachingAssignments),
    by(s.timetableSlots), by(s.payments), by(s.transportAssignments), by(s.stops), by(s.trips),
  ]);
  const me = studentRows.find((st) => st.userId === userId("student"))!;
  const mine = links.filter((l) => l.studentId === me.id).map((l) => guardianRows.find((g) => g.id === l.guardianId)!);
  if (!mine.some((g) => g.userId)) {
    const g = mine[0];
    g.userId = "demo-guardian-home";
    await db.insert(s.user).values({ id: g.userId, name: g.name, email: `guardian.home@${DOMAIN}`, emailVerified: true });
    await db.update(s.guardians).set({ userId: g.userId }).where(eq(s.guardians.id, g.id));
  }
  const userOf = new Map(guardianRows.map((g) => [g.id, g.userId]));
  const sectionOf = new Map(enrolls.filter((e) => e.yearId === w.curYear.id).map((e) => [e.studentId, e.sectionId]));
  return {
    org: ORG,
    today: TODAY,
    userIds: Object.fromEntries(ROLE_KEYS.map((role) => [role, userId(role)])),
    staff: staffRows.map((x) => ({ id: x.id, name: x.name, userId: x.userId, pool: staffList.find((y) => y.id === x.id)?.pool ?? null })),
    sections: w.sections.map((x) => ({ id: x.id })),
    students: studentRows.filter((st) => sectionOf.has(st.id)).map((st) => ({
      id: st.id, name: st.name, sectionId: sectionOf.get(st.id)!, userId: st.userId,
      guardianUserIds: links.filter((l) => l.studentId === st.id).map((l) => userOf.get(l.guardianId)).filter((u): u is string => !!u),
    })),
    terms: terms.filter((x) => x.yearId === w.curYear.id),
    assignments: assignments.filter((x) => x.yearId === w.curYear.id),
    timetableSlots: slots.filter((x) => x.yearId === w.curYear.id),
    payments,
    transportAssignments: riders,
    stops: stops.map((x) => ({ ...x, lat: Number(x.lat), lng: Number(x.lng) })),
    trips,
  };
}

async function main() {
  console.log(`Seeding ${SLUG} (today is ${TODAY}, BS ${CUR} month ${NOW_MONTH})`);
  await wipe();
  await school();
  await calendar();
  const staffList = await staffArea();
  const world = await structure(staffList);
  const folks = await people(world);
  const bus = await transport(world, folks);
  await fees(world, folks, bus);
  await attendance(world, folks, staffList);
  await examArea(world, folks);
  await communications(world, folks, bus, staffList);
  await admissions(world, folks);
  await frontOffice(world, folks);
  await extras(await extrasCtx(world, staffList));

  console.log("\nLogin emails (email OTP, no passwords)");
  for (const role of ROLE_KEYS) console.log(`  ${(role === "owner" ? "(your account)" : emailOf(role)).padEnd(30)}${ROLES[role]}`);
  const guardianLogins = folks.guardians.filter((g) => g.userId).slice(0, 3);
  for (const g of guardianLogins) console.log(`  ${g.email!.padEnd(30)}Guardian (${g.name})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
