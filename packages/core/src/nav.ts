import { OWNERS, ACADEMIC, CLASSWORK, DRIVING, FINANCE, LEADERS, RECORDS, ROLE_KEYS, STAFF_ROLES, TEACHING, TRANSPORT, type Role } from "./roles";

export type NavItem = { href: string; label: string; icon: string; roles: readonly Role[]; keywords?: string };
export type NavSection = { title?: string; items: NavItem[] };

const ALL = ROLE_KEYS;
const STAFF = STAFF_ROLES;

export const NAV: NavSection[] = [
  { items: [{ href: "/app", label: "Home", icon: "home", roles: ALL }, { href: "/app/audit", label: "Audit log", icon: "eye", roles: OWNERS, keywords: "history changes who approved scanned booked activity" }] },
  {
    title: "Daily",
    items: [
      { href: "/app/attendance", label: "Attendance", icon: "clipboard", roles: CLASSWORK, keywords: "roll call absent" },
      { href: "/app/attendance/reports", label: "Attendance reports", icon: "trend", roles: LEADERS, keywords: "present absent late monthly low" },
      { href: "/app/attendance/staff", label: "Staff attendance", icon: "check-circle", roles: ["office"], keywords: "staff present absent" },
      { href: "/app/calendar", label: "Calendar", icon: "calendar", roles: ALL, keywords: "holidays events exam dates schedule" },
      { href: "/app/timetable", label: "Timetable", icon: "grid", roles: TEACHING, keywords: "periods schedule substitution" },
      { href: "/app/classroom", label: "Classroom", icon: "cap", roles: [...CLASSWORK, "student"], keywords: "class stream materials polls chat" },
      { href: "/app/homework", label: "Homework", icon: "book", roles: ["coordinator", "teacher"], keywords: "diary" },
      { href: "/app/driver", label: "Trips", icon: "route", roles: DRIVING, keywords: "driver boarding sos" },
      { href: "/app/leave", label: "Leave", icon: "leaf", roles: STAFF, keywords: "time off approval" },
      { href: "/app/leave/students", label: "Student leave", icon: "clock", roles: ["coordinator", "teacher", "office"], keywords: "pupil absence guardian request" },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/app/students", label: "Students", icon: "users", roles: [...RECORDS, "teacher", "accountant"], keywords: "pupils guardians parents" },
      { href: "/app/staff", label: "Staff", icon: "user", roles: [...LEADERS, "office"], keywords: "teachers team invite" },
      { href: "/app/admissions", label: "Admissions", icon: "door", roles: RECORDS, keywords: "applications enquiry intake" },
    ],
  },
  {
    title: "Academics",
    items: [{ href: "/app/exams", label: "Exams", icon: "file", roles: TEACHING, keywords: "marks results report cards gpa" }],
  },
  {
    title: "Money",
    items: [{ href: "/app/fees", label: "Fees", icon: "wallet", roles: FINANCE, keywords: "invoices payments receipts dues" }],
  },
  {
    title: "Community",
    items: [
      { href: "/app/notices", label: "Notices", icon: "megaphone", roles: STAFF, keywords: "circulars announcements emergency" },
      { href: "/app/messages", label: "Messages", icon: "message", roles: CLASSWORK, keywords: "parents threads ptm consent" },
      { href: "/app/messages/ptm", label: "Meetings", icon: "ticket", roles: ["office"], keywords: "ptm parent teacher meeting booking" },
      { href: "/app/transport", label: "Transport", icon: "bus", roles: TRANSPORT, keywords: "routes stops buses" },
    ],
  },
  {
    title: "Office",
    items: [
      { href: "/app/front-office", label: "Front office", icon: "shield", roles: [...RECORDS, "teacher"], keywords: "visitors gate pass infirmary pickup" },
      { href: "/app/certificates", label: "Certificates", icon: "award", roles: RECORDS, keywords: "character transfer id cards" },
      { href: "/app/reports", label: "Reports", icon: "chart", roles: [...LEADERS, "accountant", "coordinator"], keywords: "dashboard export" },
    ],
  },
  {
    title: "School",
    items: [
      { href: "/app/setup", label: "Setup", icon: "settings", roles: ACADEMIC, keywords: "profile years grades sections subjects rooms" },
    ],
  },
];

export function navFor(roles: Role | readonly Role[]): NavSection[] {
  const mine = typeof roles === "string" ? [roles] : roles;
  return NAV.map((s) => ({ ...s, items: s.items.filter((i) => i.roles.some((r) => mine.includes(r))) })).filter((s) => s.items.length);
}

