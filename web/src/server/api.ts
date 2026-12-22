import "server-only";
import { z } from "zod";
import { OWNERS, ACADEMIC, CLASSROOM, CLASSWORK, DRIVING, FINANCE, LEADERS, RECORDS, STAFF_ROLES, TEACHING, TRANSPORT } from "@campus/core/roles";
import { action, actionRoles, reads } from "@/server/action";
import type { ActionResult } from "@campus/core/result";
import type { Role } from "@campus/core/roles";
import { accountState } from "@/server/account";
import { loadHome } from "@/server/dashboard";
import { loader, need } from "@/server/loader";
import { enrollmentReport } from "@/server/reports";
import * as my from "@/server/student";
import * as classroom from "@/server/classroom";
import { studentAttendance, studentFees, studentPickup, studentResults } from "@/server/student-records";
import { search } from "@/app/app/search";
import { acceptInvite } from "@/app/invite/[id]/actions";
import { createSchool } from "@/app/onboarding/actions";
import * as admissions from "@/app/app/admissions/data";
import * as attendance from "@/app/app/attendance/data";
import { loadAudit } from "@/app/app/audit/data";
import * as certificates from "@/app/app/certificates/data";
import { loadDriver } from "@/app/app/driver/data";
import * as exams from "@/app/app/exams/data";
import * as fees from "@/app/app/fees/data";
import * as frontOffice from "@/app/app/front-office/data";
import * as homework from "@/app/app/homework/data";
import * as leave from "@/app/app/leave/data";
import * as messages from "@/app/app/messages/data";
import * as notices from "@/app/app/notices/data";
import * as setup from "@/app/app/setup/data";
import * as staff from "@/app/app/staff/data";
import { loadStudents } from "@/app/app/students/data";
import { loadStudent } from "@/app/app/students/[id]/data";
import * as timetable from "@/app/app/timetable/data";
import * as transport from "@/app/app/transport/data";
import * as setupActions from "@/app/app/setup/actions";
import * as examsActions from "@/app/app/exams/actions";
import * as studentsActions from "@/app/app/students/actions";
import * as staffActions from "@/app/app/staff/actions";
import * as feesActions from "@/app/app/fees/actions";
import * as timetableActions from "@/app/app/timetable/actions";
import * as admissionsActions from "@/app/app/admissions/actions";
import * as noticesActions from "@/app/app/notices/actions";
import * as messagesActions from "@/app/app/messages/actions";
import * as leaveActions from "@/app/app/leave/actions";
import * as driverActions from "@/app/app/driver/actions";
import * as auditActions from "@/app/app/audit/actions";
import * as transportActions from "@/app/app/transport/actions";
import * as attendanceActions from "@/app/app/attendance/actions";
import * as homeworkActions from "@/app/app/homework/actions";
import * as frontOfficeActions from "@/app/app/front-office/actions";
import * as certificatesActions from "@/app/app/certificates/actions";
import * as reportsActions from "@/app/app/reports/actions";
import * as studentsImportActions from "@/app/app/students/import/actions";
import * as pickupActions from "@/app/app/students/[id]/pickup-actions";
import * as sessionsActions from "@/app/app/account/sessions/actions";
import * as classroomActions from "@/app/app/classroom/actions";

type Prefixed<P extends string, T> = { [K in keyof T & string as `${P}.${K}`]: T[K] };

function prefix<P extends string, T extends object>(name: P, module: T) {
  return Object.fromEntries(Object.entries(module).map(([key, fn]) => [`${name}.${key}`, fn])) as Prefixed<P, T>;
}

const SETUP = [...ACADEMIC, "office"] as const;
const STAFF_DESK = [...LEADERS, "office"] as const;
const PEOPLE = [...RECORDS, "teacher", "accountant"] as const;
const ROLL = [...CLASSWORK, "office"] as const;
const STUDENT = ["student"] as const;
const anyYear = { year: false };

const loaders = {
  "account.state": stateWithAccess,
  "account.acceptInvite": (input: { id: string }) => acceptInvite(String(input?.id ?? "")),
  "account.createSchool": createSchool,
  "search.query": action(STAFF_ROLES, z.object({ q: z.string().max(80) }), ({ q }) => search(q)),

  "home.load": loader(null, (c) => loadHome(c), anyYear),

  "my.home": loader(STUDENT, my.loadMyHome),
  "my.timetable": loader(STUDENT, my.loadMyTimetable),
  "my.homework": loader(STUDENT, my.loadMyHomework),
  "my.diary": loader(STUDENT, my.loadMyDiary),
  "my.attendance": loader(STUDENT, my.loadMyAttendance),
  "my.results": loader(STUDENT, my.loadMyResults),
  "my.fees": loader(STUDENT, my.loadMyFees),
  "my.leave": loader(STUDENT, my.loadMyLeave),
  "my.bus": loader(STUDENT, my.loadMyBus),

  "attendance.rollCall": loader(ROLL, attendance.loadRollCall),
  "attendance.report": loader(TEACHING, attendance.loadAttendanceReport),
  "attendance.staff": loader(STAFF_DESK, attendance.loadStaffAttendance, anyYear),

  "timetable.week": loader(TEACHING, timetable.loadTimetable),
  "timetable.substitutions": loader(ACADEMIC, timetable.loadSubstitutions),

  "homework.list": loader(CLASSWORK, homework.loadHomework),
  "homework.detail": loader(CLASSWORK, (c, q) => homework.loadHomeworkDetail(c, need(q))),
  "homework.diary": loader(CLASSWORK, homework.loadDiary),

  "driver.today": loader(DRIVING, loadDriver, anyYear),

  "classroom.list": loader(CLASSROOM, classroom.loadClassrooms),
  "classroom.detail": loader(CLASSROOM, (c, q) => classroom.loadClass(c, need(q))),
  "classroom.chat": loader(CLASSROOM, (c, q) => classroom.loadChat(c, need(q), typeof q.channel === "string" ? q.channel : undefined)),
  "classroom.channels": loader(CLASSROOM, (c, q) => classroom.loadChannels(c, need(q))),

  "leave.staff": loader(STAFF_ROLES, leave.loadStaffLeave),
  "leave.students": loader(ROLL, leave.loadStudentLeave),

  "students.list": loader(PEOPLE, loadStudents, anyYear),
  "students.detail": loader(PEOPLE, (c, q) => loadStudent(c, need(q)), anyYear),
  "students.attendance": loader(PEOPLE, (c, q) => studentAttendance(c, need(q)), anyYear),
  "students.results": loader(TEACHING, (c, q) => studentResults(c, need(q)), anyYear),
  "students.fees": loader(FINANCE, (c, q) => studentFees(c, need(q), 20), anyYear),
  "students.pickup": loader(RECORDS, (c, q) => studentPickup(c, need(q)), anyYear),

  "staff.list": loader(STAFF_DESK, staff.loadStaffList, anyYear),
  "staff.member": loader(STAFF_DESK, (c, q) => staff.loadStaffMember(c, need(q)), anyYear),

  "admissions.cycles": loader(RECORDS, admissions.loadCycles),
  "admissions.cycle": loader(RECORDS, (c, q) => admissions.loadCycleHeader(c, need(q)), anyYear),
  "admissions.pipeline": loader(RECORDS, (c, q) => admissions.loadPipeline(c, need(q)), anyYear),
  "admissions.merit": loader(RECORDS, (c, q) => admissions.loadMerit(c, need(q)), anyYear),
  "admissions.application": loader(RECORDS, (c, q) => admissions.loadApplication(c, need(q), need(q, "appId"))),

  "exams.list": loader(TEACHING, exams.loadExams),
  "exams.header": loader(TEACHING, (c, q) => exams.loadExamHeader(c, need(q))),
  "exams.setup": loader(ACADEMIC, (c, q) => exams.loadExamSetup(c, need(q))),
  "exams.marks": loader(TEACHING, (c, q) => exams.loadMarksIndex(c, need(q))),
  "exams.sheet": loader(TEACHING, (c, q) => exams.loadMarksSheet(c, need(q), need(q, "subjectId"), q)),
  "exams.ledger": loader(TEACHING, (c, q) => exams.loadLedgerView(c, need(q), q)),
  "exams.reportCards": loader(TEACHING, (c, q) => exams.loadReportCards(c, need(q), q)),
  "exams.cas": loader(TEACHING, exams.loadCas),

  "fees.overview": loader(FINANCE, fees.loadFeesOverview),
  "fees.dues": loader(FINANCE, fees.loadDuesList),
  "fees.invoices": loader(FINANCE, fees.loadInvoices),
  "fees.invoice": loader(FINANCE, (c, q) => fees.loadInvoiceDetail(c, need(q))),
  "fees.refunds": loader(FINANCE, fees.loadRefunds),
  "fees.report": loader(FINANCE, fees.loadFeeReport),
  "fees.structure": loader(FINANCE, fees.loadStructure),
  "fees.receipt": loader(FINANCE, (c, q) => fees.loadReceipt(c, need(q)), anyYear),

  "notices.list": loader(null, notices.loadNotices, anyYear),
  "notices.detail": loader(null, (c, q) => notices.loadNotice(c, need(q)), anyYear),
  "notices.consentForms": loader(RECORDS, notices.loadConsentForms, anyYear),
  "notices.consentForm": loader(RECORDS, (c, q) => notices.loadConsentForm(c, need(q)), anyYear),
  "notices.gallery": loader(null, notices.loadGallery, anyYear),
  "notices.album": loader(null, (c, q) => notices.loadAlbum(c, need(q)), anyYear),

  "messages.inbox": loader(CLASSWORK, messages.loadInbox),
  "messages.thread": loader(CLASSWORK, (c, q) => messages.loadThread(c, need(q)), anyYear),
  "messages.ptm": loader(ROLL, messages.loadPtm),

  "transport.board": loader(TRANSPORT, transport.loadBoard, anyYear),
  "transport.buses": loader(TRANSPORT, transport.loadBuses, anyYear),
  "transport.routes": loader(TRANSPORT, transport.loadRoutes, anyYear),
  "transport.route": loader(TRANSPORT, (c, q) => transport.loadRoute(c, need(q)), anyYear),
  "transport.assignments": loader(TRANSPORT, transport.loadAssignments),
  "transport.trips": loader(TRANSPORT, transport.loadTripReport, anyYear),

  "frontOffice.visitors": loader(RECORDS, frontOffice.loadVisitorLog, anyYear),
  "frontOffice.gatePasses": loader([...RECORDS, "teacher"], frontOffice.loadGatePassLog, anyYear),
  "frontOffice.infirmary": loader(RECORDS, frontOffice.loadInfirmaryLog, anyYear),

  "certificates.register": loader(RECORDS, certificates.loadRegister, anyYear),
  "certificates.issueForm": loader(RECORDS, certificates.loadIssue, anyYear),
  "certificates.idCards": loader(RECORDS, certificates.loadIdCards),
  "certificates.detail": loader(RECORDS, (c, q) => certificates.loadCertificate(c, need(q)), anyYear),

  "reports.enrollment": loader(ACADEMIC, (c) => enrollmentReport(c)),
  "audit.list": loader(OWNERS, loadAudit, anyYear),

  "setup.profile": loader(SETUP, setup.loadProfile, anyYear),
  "setup.years": loader(SETUP, setup.loadYears, anyYear),
  "setup.calendar": loader(null, setup.loadCalendarSetup, anyYear),
  "setup.structure": loader(SETUP, setup.loadStructureSetup, anyYear),
  "setup.subjects": loader(SETUP, setup.loadSubjectsSetup, anyYear),
  "setup.schedule": loader(SETUP, setup.loadSchedule, anyYear),
  "setup.more": loader(SETUP, setup.loadMore, anyYear),
};

export const api = {
  ...loaders,
  ...prefix("setup", setupActions),
  ...prefix("exams", examsActions),
  ...prefix("students", studentsActions),
  ...prefix("staff", staffActions),
  ...prefix("fees", feesActions),
  ...prefix("timetable", timetableActions),
  ...prefix("admissions", admissionsActions),
  ...prefix("notices", noticesActions),
  ...prefix("messages", messagesActions),
  ...prefix("leave", leaveActions),
  ...prefix("driver", driverActions),
  ...prefix("audit", auditActions),
  ...prefix("transport", transportActions),
  ...prefix("attendance", attendanceActions),
  ...prefix("homework", homeworkActions),
  ...prefix("frontOffice", frontOfficeActions),
  ...prefix("certificates", certificatesActions),
  ...prefix("reports", reportsActions),
  ...prefix("studentsImport", studentsImportActions),
  ...prefix("pickup", pickupActions),
  ...prefix("sessions", sessionsActions),
  ...prefix("classroom", classroomActions),
};

reads.add(stateWithAccess);

export type Api = typeof api;

const names = new Map<unknown, string>(Object.entries(api).map(([name, fn]) => [fn, name]));
export const actionName = (fn: unknown) => names.get(fn) ?? "unknown.action";

type AccountData = Extract<Awaited<ReturnType<typeof accountState>>, { ok: true }>["data"];

async function stateWithAccess(): Promise<ActionResult<AccountData & { can: string[] }>> {
  const result = await accountState();
  if (!result.ok) return result;
  const role = result.data.role as Role | null;
  const roles = result.data.roles as Role[];
  const can = role ? Object.entries(api).filter(([, fn]) => ((r) => (r ? r.some((x) => roles.includes(x)) : true))(actionRoles.get(fn))).map(([name]) => name) : [];
  return { ok: true, data: { ...result.data, can } };
}
