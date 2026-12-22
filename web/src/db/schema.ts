import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  real,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { organization, session, user } from "./auth-schema";

export * from "./auth-schema";

const id = () => uuid().primaryKey().$defaultFn(uuidv7);
const schoolId = () => text().notNull().references(() => organization.id, { onDelete: "cascade" });
const stamps = {
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
};
const paisa = () => bigint({ mode: "number" });
const day = () => date({ mode: "string" });
const ref = (table: () => { id: AnyPgColumn }, onDelete: "cascade" | "set null" | "restrict" = "cascade") =>
  uuid().references(() => table().id, { onDelete });

export const levelKind = pgEnum("level_kind", ["pre_primary", "basic", "secondary", "plus_two"]);
export const gender = pgEnum("gender", ["female", "male", "other"]);
export const studentStatus = pgEnum("student_status", ["active", "transferred", "left", "alumni"]);
export const staffStatus = pgEnum("staff_status", ["active", "on_leave", "left"]);
export const attendanceStatus = pgEnum("attendance_status", ["present", "absent", "late", "leave"]);
export const requestStatus = pgEnum("request_status", ["waiting", "approved", "rejected"]);
export const examStatus = pgEnum("exam_status", ["draft", "marks_open", "locked", "published"]);
export const feeCadence = pgEnum("fee_cadence", ["one_time", "monthly", "term", "annual"]);
export const concessionKind = pgEnum("concession_kind", ["percent", "amount"]);
export const invoiceStatus = pgEnum("invoice_status", ["due", "partial", "paid", "void"]);
export const paymentMethod = pgEnum("payment_method", ["cash", "cheque", "bank", "qr"]);
export const admissionStage = pgEnum("admission_stage", ["enquiry", "applied", "test_scheduled", "result", "offer", "admitted", "declined"]);
export const intake = pgEnum("intake", ["main", "plus_two"]);
export const calendarKind = pgEnum("calendar_kind", ["holiday", "event", "exam"]);
export const threadTopic = pgEnum("thread_topic", ["question", "meeting", "concern"]);
export const jobStatus = pgEnum("job_status", ["queued", "running", "done", "dead"]);
export const tripKind = pgEnum("trip_kind", ["pickup", "drop"]);
export const certificateKind = pgEnum("certificate_kind", ["character", "transfer", "bonafide", "marksheet"]);

export const schoolProfile = pgTable("school_profile", {
  schoolId: text().primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  tagline: text(),
  address: text(),
  phone: text(),
  email: text(),
  website: text(),
  panNo: text(),
  brandColor: text().default("#349dff").notNull(),
  logoKey: text(),
  letterheadKey: text(),
  principalSignatureKey: text(),
  establishedBs: smallint(),
  ...stamps,
});

export const academicYears = pgTable("academic_years", {
  id: id(),
  schoolId: schoolId(),
  bsYear: smallint().notNull(),
  startsOn: day().notNull(),
  endsOn: day().notNull(),
  isCurrent: boolean().default(false).notNull(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.bsYear)]);

export const terms = pgTable("terms", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  name: text().notNull(),
  startsOn: day().notNull(),
  endsOn: day().notNull(),
  position: smallint().notNull(),
  ...stamps,
});

export const calendarEntries = pgTable("calendar_entries", {
  id: id(),
  schoolId: schoolId(),
  kind: calendarKind().notNull(),
  title: text().notNull(),
  startsOn: day().notNull(),
  endsOn: day().notNull(),
  notes: text(),
  ...stamps,
}, (t) => [index().on(t.schoolId, t.startsOn)]);

export const levels = pgTable("levels", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  kind: levelKind().notNull(),
  position: smallint().notNull(),
  ...stamps,
});

export const grades = pgTable("grades", {
  id: id(),
  schoolId: schoolId(),
  levelId: ref(() => levels).notNull(),
  name: text().notNull(),
  position: smallint().notNull(),
  ...stamps,
});

export const rooms = pgTable("rooms", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  capacity: smallint(),
  ...stamps,
});

export const houses = pgTable("houses", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  color: text().notNull(),
  ...stamps,
});

export const streams = pgTable("streams", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  ...stamps,
});

export const staff = pgTable("staff", {
  id: id(),
  schoolId: schoolId(),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  name: text().notNull(),
  gender: gender(),
  email: text(),
  phone: text(),
  designation: text(),
  photoKey: text(),
  joinedOn: day(),
  status: staffStatus().default("active").notNull(),
  ...stamps,
}, (t) => [index().on(t.schoolId), uniqueIndex().on(t.schoolId, t.userId)]);

export const sections = pgTable("sections", {
  id: id(),
  schoolId: schoolId(),
  gradeId: ref(() => grades).notNull(),
  name: text().notNull(),
  classTeacherId: ref(() => staff, "set null"),
  roomId: ref(() => rooms, "set null"),
  ...stamps,
});

export const subjects = pgTable("subjects", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  code: text(),
  creditHours: numeric({ precision: 4, scale: 2, mode: "number" }),
  theoryFull: smallint().default(100).notNull(),
  practicalFull: smallint().default(0).notNull(),
  ...stamps,
});

export const gradeSubjects = pgTable("grade_subjects", {
  id: id(),
  schoolId: schoolId(),
  gradeId: ref(() => grades).notNull(),
  subjectId: ref(() => subjects).notNull(),
  streamId: ref(() => streams),
  electiveGroup: text(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.gradeId, t.subjectId, t.streamId)]);

export const buses = pgTable("buses", {
  id: id(),
  schoolId: schoolId(),
  number: text().notNull(),
  vehicle: text().$type<"bus" | "van">().notNull().default("bus"),
  plate: text(),
  capacity: smallint(),
  driverName: text(),
  driverPhone: text(),
  helperName: text(),
  ...stamps,
});

export const students = pgTable("students", {
  id: id(),
  schoolId: schoolId(),
  admissionNo: text().notNull(),
  name: text().notNull(),
  nameNe: text(),
  gender: gender(),
  dob: day(),
  photoKey: text(),
  bloodGroup: text(),
  address: text(),
  medicalNotes: text(),
  allergies: text(),
  houseId: ref(() => houses, "set null"),
  status: studentStatus().default("active").notNull(),
  joinedOn: day(),
  leftOn: day(),
  leftReason: text(),
  photoConsent: boolean().default(true).notNull(),
  email: text(),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.admissionNo), index().on(t.schoolId, t.name), uniqueIndex().on(t.schoolId, t.userId)]);

export const guardians = pgTable("guardians", {
  id: id(),
  schoolId: schoolId(),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  name: text().notNull(),
  phone: text(),
  email: text(),
  occupation: text(),
  address: text(),
  ...stamps,
}, (t) => [index().on(t.schoolId, t.phone), index().on(t.schoolId, t.email)]);

export const studentGuardians = pgTable("student_guardians", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  guardianId: ref(() => guardians).notNull(),
  relation: text().notNull(),
  isPrimary: boolean().default(false).notNull(),
}, (t) => [uniqueIndex().on(t.studentId, t.guardianId)]);

export const enrollments = pgTable("enrollments", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  studentId: ref(() => students).notNull(),
  sectionId: ref(() => sections, "restrict").notNull(),
  streamId: ref(() => streams, "set null"),
  rollNo: smallint(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.yearId, t.studentId), index().on(t.sectionId)]);

export const subjectEnrollments = pgTable("subject_enrollments", {
  id: id(),
  schoolId: schoolId(),
  enrollmentId: ref(() => enrollments).notNull(),
  subjectId: ref(() => subjects).notNull(),
}, (t) => [uniqueIndex().on(t.enrollmentId, t.subjectId)]);

export const teachingAssignments = pgTable("teaching_assignments", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  staffId: ref(() => staff).notNull(),
  sectionId: ref(() => sections).notNull(),
  subjectId: ref(() => subjects).notNull(),
}, (t) => [uniqueIndex().on(t.yearId, t.sectionId, t.subjectId)]);

export const documents = pgTable("documents", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students),
  staffId: ref(() => staff),
  name: text().notNull(),
  fileKey: text().notNull(),
  mime: text().notNull(),
  size: integer().notNull(),
  ...stamps,
});

export const periods = pgTable("periods", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  startsAt: time().notNull(),
  endsAt: time().notNull(),
  isBreak: boolean().default(false).notNull(),
  position: smallint().notNull(),
});

export const timetableSlots = pgTable("timetable_slots", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  sectionId: ref(() => sections).notNull(),
  weekday: smallint().notNull(),
  periodId: ref(() => periods).notNull(),
  subjectId: ref(() => subjects).notNull(),
  staffId: ref(() => staff, "set null"),
  roomId: ref(() => rooms, "set null"),
  electiveGroup: text(),
  ...stamps,
}, (t) => [index().on(t.sectionId, t.weekday), index().on(t.staffId, t.weekday, t.periodId)]);

export const substitutions = pgTable("substitutions", {
  id: id(),
  schoolId: schoolId(),
  slotId: ref(() => timetableSlots).notNull(),
  on: day().notNull(),
  staffId: ref(() => staff).notNull(),
  reason: text(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.slotId, t.on)]);

export const leaveTypes = pgTable("leave_types", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  annualDays: smallint().notNull(),
});

export const staffLeaves = pgTable("staff_leaves", {
  id: id(),
  schoolId: schoolId(),
  staffId: ref(() => staff).notNull(),
  typeId: ref(() => leaveTypes, "restrict").notNull(),
  startsOn: day().notNull(),
  endsOn: day().notNull(),
  days: numeric({ precision: 4, scale: 1, mode: "number" }).notNull(),
  reason: text().notNull(),
  status: requestStatus().default("waiting").notNull(),
  decidedBy: text().references(() => user.id),
  decidedAt: timestamp({ withTimezone: true }),
  ...stamps,
});

export const studentLeaves = pgTable("student_leaves", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  startsOn: day().notNull(),
  endsOn: day().notNull(),
  reason: text().notNull(),
  attachmentKey: text(),
  requestedBy: text().references(() => user.id),
  status: requestStatus().default("waiting").notNull(),
  decidedBy: text().references(() => user.id),
  decidedAt: timestamp({ withTimezone: true }),
  ...stamps,
}, (t) => [index().on(t.schoolId, t.studentId)]);

export const attendanceSessions = pgTable("attendance_sessions", {
  id: id(),
  schoolId: schoolId(),
  sectionId: ref(() => sections).notNull(),
  on: day().notNull(),
  periodId: ref(() => periods),
  subjectId: ref(() => subjects),
  takenBy: text().references(() => user.id),
  submittedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  ...stamps,
}, (t) => [unique().on(t.sectionId, t.on, t.periodId).nullsNotDistinct(), index().on(t.schoolId, t.on)]);

export const attendanceMarks = pgTable("attendance_marks", {
  id: id(),
  schoolId: schoolId(),
  sessionId: ref(() => attendanceSessions).notNull(),
  studentId: ref(() => students).notNull(),
  status: attendanceStatus().notNull(),
  note: text(),
}, (t) => [uniqueIndex().on(t.sessionId, t.studentId), index().on(t.studentId)]);

export const staffAttendance = pgTable("staff_attendance", {
  id: id(),
  schoolId: schoolId(),
  staffId: ref(() => staff).notNull(),
  on: day().notNull(),
  status: attendanceStatus().notNull(),
  checkInAt: time(),
}, (t) => [uniqueIndex().on(t.staffId, t.on), index().on(t.schoolId, t.on)]);

export const homework = pgTable("homework", {
  id: id(),
  schoolId: schoolId(),
  sectionId: ref(() => sections).notNull(),
  subjectId: ref(() => subjects).notNull(),
  staffId: ref(() => staff, "set null"),
  title: text().notNull(),
  body: text(),
  dueOn: day().notNull(),
  attachments: jsonb().$type<{ key: string; name: string }[]>().default([]).notNull(),
  ...stamps,
}, (t) => [index().on(t.sectionId, t.dueOn)]);

export const diaryNotes = pgTable("diary_notes", {
  id: id(),
  schoolId: schoolId(),
  sectionId: ref(() => sections).notNull(),
  staffId: ref(() => staff, "set null"),
  on: day().notNull(),
  body: text().notNull(),
  ...stamps,
}, (t) => [index().on(t.sectionId, t.on)]);

export const reads = pgTable("reads", {
  id: id(),
  schoolId: schoolId(),
  entity: text().notNull(),
  entityId: uuid().notNull(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  acknowledged: boolean().default(false).notNull(),
  readAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex().on(t.entity, t.entityId, t.userId)]);

export const gradingScales = pgTable("grading_scales", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  bands: jsonb().$type<{ min: number; letter: string; gpa: number; remark: string }[]>().notNull(),
  failBelow: smallint().default(35).notNull(),
  ...stamps,
});

export const exams = pgTable("exams", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  termId: ref(() => terms, "set null"),
  scaleId: ref(() => gradingScales, "restrict").notNull(),
  name: text().notNull(),
  startsOn: day(),
  endsOn: day(),
  status: examStatus().default("draft").notNull(),
  publishAt: timestamp({ withTimezone: true }),
  ...stamps,
});

export const examSubjects = pgTable("exam_subjects", {
  id: id(),
  schoolId: schoolId(),
  examId: ref(() => exams).notNull(),
  gradeId: ref(() => grades).notNull(),
  subjectId: ref(() => subjects).notNull(),
  theoryFull: smallint().notNull(),
  practicalFull: smallint().default(0).notNull(),
  heldOn: day(),
  lockedAt: timestamp({ withTimezone: true }),
}, (t) => [uniqueIndex().on(t.examId, t.gradeId, t.subjectId)]);

export const marks = pgTable("marks", {
  id: id(),
  schoolId: schoolId(),
  examSubjectId: ref(() => examSubjects).notNull(),
  studentId: ref(() => students).notNull(),
  theory: numeric({ precision: 5, scale: 2, mode: "number" }),
  practical: numeric({ precision: 5, scale: 2, mode: "number" }),
  absent: boolean().default(false).notNull(),
  enteredBy: text().references(() => user.id),
  ...stamps,
}, (t) => [uniqueIndex().on(t.examSubjectId, t.studentId)]);

export const casRecords = pgTable("cas_records", {
  id: id(),
  schoolId: schoolId(),
  termId: ref(() => terms).notNull(),
  studentId: ref(() => students).notNull(),
  subjectId: ref(() => subjects).notNull(),
  indicator: text().notNull(),
  rating: smallint().notNull(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.termId, t.studentId, t.subjectId, t.indicator)]);

export const feeHeads = pgTable("fee_heads", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  cadence: feeCadence().notNull(),
  ...stamps,
});

export const feeStructures = pgTable("fee_structures", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  gradeId: ref(() => grades).notNull(),
  streamId: ref(() => streams),
  headId: ref(() => feeHeads).notNull(),
  amount: paisa().notNull(),
  months: smallint().array(),
  ...stamps,
}, (t) => [unique().on(t.yearId, t.gradeId, t.streamId, t.headId).nullsNotDistinct()]);

export const concessions = pgTable("concessions", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  studentId: ref(() => students).notNull(),
  headId: ref(() => feeHeads),
  kind: concessionKind().notNull(),
  value: integer().notNull(),
  reason: text().notNull(),
  isScholarship: boolean().default(false).notNull(),
  ...stamps,
});

export const invoices = pgTable("invoices", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  studentId: ref(() => students).notNull(),
  number: integer().notNull(),
  bsYear: smallint().notNull(),
  bsMonth: smallint().notNull(),
  issuedOn: day().notNull(),
  dueOn: day().notNull(),
  total: paisa().notNull(),
  paid: paisa().default(0).notNull(),
  status: invoiceStatus().default("due").notNull(),
  voidReason: text(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.number), uniqueIndex().on(t.studentId, t.bsYear, t.bsMonth), index().on(t.schoolId, t.status)]);

export const invoiceLines = pgTable("invoice_lines", {
  id: id(),
  schoolId: schoolId(),
  invoiceId: ref(() => invoices).notNull(),
  headId: ref(() => feeHeads, "set null"),
  label: text().notNull(),
  amount: paisa().notNull(),
  discount: paisa().default(0).notNull(),
});

export const payments = pgTable("payments", {
  id: id(),
  schoolId: schoolId(),
  invoiceId: ref(() => invoices, "restrict").notNull(),
  studentId: ref(() => students).notNull(),
  receiptNo: integer().notNull(),
  amount: paisa().notNull(),
  method: paymentMethod().notNull(),
  reference: text(),
  receivedOn: day().notNull(),
  receivedBy: text().references(() => user.id),
  voidedAt: timestamp({ withTimezone: true }),
  voidReason: text(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.receiptNo), index().on(t.schoolId, t.receivedOn)]);

export const refunds = pgTable("refunds", {
  id: id(),
  schoolId: schoolId(),
  paymentId: ref(() => payments, "restrict").notNull(),
  amount: paisa().notNull(),
  reason: text().notNull(),
  status: requestStatus().default("waiting").notNull(),
  requestedBy: text().references(() => user.id),
  decidedBy: text().references(() => user.id),
  ...stamps,
});

export const counters = pgTable("counters", {
  schoolId: schoolId(),
  name: text().notNull(),
  value: integer().default(0).notNull(),
}, (t) => [uniqueIndex().on(t.schoolId, t.name)]);

export const admissionCycles = pgTable("admission_cycles", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  intake: intake().notNull(),
  name: text().notNull(),
  opensOn: day().notNull(),
  closesOn: day().notNull(),
  seats: smallint(),
  scholarshipSeats: smallint().default(0).notNull(),
  ...stamps,
});

export const applications = pgTable("applications", {
  id: id(),
  schoolId: schoolId(),
  cycleId: ref(() => admissionCycles).notNull(),
  number: integer().notNull(),
  stage: admissionStage().default("applied").notNull(),
  studentName: text().notNull(),
  dob: day(),
  gender: gender(),
  gradeId: ref(() => grades, "set null"),
  streamId: ref(() => streams, "set null"),
  guardianName: text().notNull(),
  guardianPhone: text().notNull(),
  guardianEmail: text(),
  previousSchool: text(),
  address: text(),
  testOn: timestamp({ withTimezone: true }),
  testScore: numeric({ precision: 5, scale: 2, mode: "number" }),
  scholarship: boolean().default(false).notNull(),
  notes: text(),
  studentId: ref(() => students, "set null"),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.number), index().on(t.cycleId, t.stage)]);

export const announcements = pgTable("announcements", {
  id: id(),
  schoolId: schoolId(),
  title: text().notNull(),
  body: text().notNull(),
  audience: jsonb().$type<Audience>().notNull(),
  emergency: boolean().default(false).notNull(),
  needsAck: boolean().default(false).notNull(),
  authorId: text().references(() => user.id),
  publishedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  ...stamps,
}, (t) => [index().on(t.schoolId, t.publishedAt)]);

export type Audience =
  | { kind: "school" }
  | { kind: "level" | "grade" | "section" | "route"; ids: string[] }
  | { kind: "staff" };

export const threads = pgTable("threads", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  guardianUserId: text().notNull().references(() => user.id),
  staffId: ref(() => staff, "set null"),
  topic: threadTopic().notNull(),
  subject: text().notNull(),
  closedAt: timestamp({ withTimezone: true }),
  ...stamps,
}, (t) => [index().on(t.schoolId, t.staffId, t.updatedAt)]);

export const messages = pgTable("messages", {
  id: id(),
  schoolId: schoolId(),
  threadId: ref(() => threads).notNull(),
  authorId: text().notNull().references(() => user.id),
  body: text().notNull(),
  ...stamps,
}, (t) => [index().on(t.threadId, t.createdAt)]);

export const consentForms = pgTable("consent_forms", {
  id: id(),
  schoolId: schoolId(),
  title: text().notNull(),
  body: text().notNull(),
  audience: jsonb().$type<Audience>().notNull(),
  closesOn: day().notNull(),
  ...stamps,
});

export const consentResponses = pgTable("consent_responses", {
  id: id(),
  schoolId: schoolId(),
  formId: ref(() => consentForms).notNull(),
  studentId: ref(() => students).notNull(),
  respondedBy: text().notNull().references(() => user.id),
  agreed: boolean().notNull(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.formId, t.studentId)]);

export const ptmSlots = pgTable("ptm_slots", {
  id: id(),
  schoolId: schoolId(),
  staffId: ref(() => staff).notNull(),
  startsAt: timestamp({ withTimezone: true }).notNull(),
  minutes: smallint().default(10).notNull(),
  studentId: ref(() => students, "set null"),
  bookedBy: text().references(() => user.id),
}, (t) => [uniqueIndex().on(t.staffId, t.startsAt)]);

export const albums = pgTable("albums", {
  id: id(),
  schoolId: schoolId(),
  title: text().notNull(),
  heldOn: day().notNull(),
  photos: jsonb().$type<{ key: string; name: string }[]>().default([]).notNull(),
  ...stamps,
});

export const routes = pgTable("routes", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  busId: ref(() => buses, "set null"),
  monthlyFee: paisa().default(0).notNull(),
  ...stamps,
});

export const stops = pgTable("stops", {
  id: id(),
  schoolId: schoolId(),
  routeId: ref(() => routes).notNull(),
  name: text().notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  position: smallint().notNull(),
  pickupAt: time(),
  dropAt: time(),
}, (t) => [index().on(t.routeId, t.position)]);

export const transportAssignments = pgTable("transport_assignments", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  studentId: ref(() => students).notNull(),
  pickupStopId: ref(() => stops, "set null"),
  dropStopId: ref(() => stops, "set null"),
  ...stamps,
}, (t) => [uniqueIndex().on(t.yearId, t.studentId)]);

export const trips = pgTable("trips", {
  id: id(),
  schoolId: schoolId(),
  routeId: ref(() => routes).notNull(),
  kind: tripKind().notNull(),
  on: day().notNull(),
  startedAt: timestamp({ withTimezone: true }),
  endedAt: timestamp({ withTimezone: true }),
  lateMinutes: smallint().default(0).notNull(),
}, (t) => [uniqueIndex().on(t.routeId, t.kind, t.on), index().on(t.schoolId, t.on)]);

export const pickupPersons = pgTable("pickup_persons", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  name: text().notNull(),
  relation: text().notNull(),
  phone: text(),
  photoKey: text(),
});

export const gatePasses = pgTable("gate_passes", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  reason: text().notNull(),
  pickedUpBy: text().notNull(),
  issuedBy: text().references(() => user.id),
  ...stamps,
});

export const visitors = pgTable("visitors", {
  id: id(),
  schoolId: schoolId(),
  name: text().notNull(),
  phone: text(),
  purpose: text().notNull(),
  meeting: text(),
  inAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  outAt: timestamp({ withTimezone: true }),
});

export const infirmaryVisits = pgTable("infirmary_visits", {
  id: id(),
  schoolId: schoolId(),
  studentId: ref(() => students).notNull(),
  complaint: text().notNull(),
  action: text().notNull(),
  sentHome: boolean().default(false).notNull(),
  recordedBy: text().references(() => user.id),
  ...stamps,
});

export const certificates = pgTable("certificates", {
  id: id(),
  schoolId: schoolId(),
  kind: certificateKind().notNull(),
  studentId: ref(() => students).notNull(),
  serial: integer().notNull(),
  token: text().notNull().unique().$defaultFn(() => crypto.randomUUID().replaceAll("-", "")),
  body: jsonb().$type<Record<string, string>>().notNull(),
  issuedBy: text().references(() => user.id),
  revokedAt: timestamp({ withTimezone: true }),
  ...stamps,
}, (t) => [uniqueIndex().on(t.schoolId, t.kind, t.serial)]);

export const auditLog = pgTable("audit_log", {
  id: id(),
  schoolId: schoolId(),
  actorId: text().references(() => user.id, { onDelete: "set null" }),
  entity: text().notNull(),
  entityId: text().notNull(),
  action: text().notNull(),
  before: jsonb(),
  after: jsonb(),
  at: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [index().on(t.schoolId, t.at), index().on(t.entity, t.entityId)]);

export const jobs = pgTable("jobs", {
  id: id(),
  kind: text().notNull(),
  payload: jsonb().notNull(),
  status: jobStatus().default("queued").notNull(),
  runAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  attempts: smallint().default(0).notNull(),
  lastError: text(),
  dedupeKey: text().unique(),
  ...stamps,
}, (t) => [index().on(t.status, t.runAt).where(sql`status = 'queued'`)]);

export const files = pgTable("files", {
  id: id(),
  schoolId: schoolId(),
  key: text().notNull().unique(),
  name: text().notNull(),
  mime: text().notNull(),
  size: integer().notNull(),
  uploadedBy: text().references(() => user.id),
  ...stamps,
});

export const tripPoints = pgTable("trip_points", {
  id: id(),
  schoolId: schoolId(),
  tripId: ref(() => trips).notNull(),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  speed: real(),
  at: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [index().on(t.tripId, t.at)]);

export const tripEvents = pgTable("trip_events", {
  id: id(),
  schoolId: schoolId(),
  tripId: ref(() => trips).notNull(),
  studentId: ref(() => students).notNull(),
  kind: text().notNull(),
  stopId: ref(() => stops, "set null"),
  at: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [index().on(t.tripId)]);

export const twoFactor = pgTable("two_factor", {
  userId: text().primaryKey().references(() => user.id, { onDelete: "cascade" }),
  secret: text().notNull(),
  recoveryCodes: text().array().notNull(),
  lastStep: bigint({ mode: "number" }).default(0).notNull(),
  confirmedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const twoFactorPasses = pgTable("two_factor_passes", {
  sessionId: text().primaryKey().references(() => session.id, { onDelete: "cascade" }),
  at: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const rateHits = pgTable("rate_hits", {
  id: id(),
  key: text().notNull(),
  at: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [index().on(t.key, t.at)]);

export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});

export const classPostKind = pgEnum("class_post_kind", ["update", "material", "question", "poll"]);

export const classPosts = pgTable("class_posts", {
  id: id(),
  schoolId: schoolId(),
  yearId: ref(() => academicYears).notNull(),
  sectionId: ref(() => sections).notNull(),
  subjectId: ref(() => subjects, "set null"),
  authorId: text().references(() => user.id, { onDelete: "set null" }),
  authorName: text().notNull(),
  kind: classPostKind().notNull(),
  body: text().notNull(),
  options: jsonb().$type<string[]>().default([]).notNull(),
  attachments: jsonb().$type<{ key: string; name: string }[]>().default([]).notNull(),
  inChat: boolean().default(false).notNull(),
  multi: boolean().default(false).notNull(),
  ...stamps,
}, (t) => [index().on(t.sectionId, t.createdAt)]);

export const classVotes = pgTable("class_votes", {
  id: id(),
  schoolId: schoolId(),
  postId: ref(() => classPosts).notNull(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  choice: smallint().notNull(),
  ...stamps,
}, (t) => [uniqueIndex().on(t.postId, t.userId, t.choice)]);

export const classMessages = pgTable("class_messages", {
  id: id(),
  schoolId: schoolId(),
  sectionId: ref(() => sections).notNull(),
  subjectId: ref(() => subjects),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  authorName: text().notNull(),
  fromStaff: boolean().default(false).notNull(),
  body: text().default("").notNull(),
  attachments: jsonb().$type<{ key: string; name: string; type: string }[]>().default([]).notNull(),
  postId: ref(() => classPosts),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (t) => [index().on(t.sectionId, t.createdAt), index().on(t.sectionId, t.subjectId, t.createdAt)]);
