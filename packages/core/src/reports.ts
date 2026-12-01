import { ACADEMIC, FINANCE, LEADERS, type Role } from "./roles";

type Report = { href: string; title: string; body: string; leaders?: boolean };
const AREAS: { title: string; roles: readonly Role[]; items: Report[] }[] = [
  {
    title: "Attendance",
    roles: ACADEMIC,
    items: [
      { href: "/app/attendance/reports", title: "Student attendance", body: "Monthly percentages by section and students below the line." },
      { href: "/app/attendance/staff", title: "Staff attendance", body: "Daily check-in and absences.", leaders: true },
    ],
  },
  {
    title: "Fees",
    roles: FINANCE,
    items: [
      { href: "/app/fees/reports?r=daybook", title: "Day book", body: "Every payment received in a date range." },
      { href: "/app/fees/reports?r=methods", title: "By payment method", body: "Cash, cheque, bank and QR totals." },
      { href: "/app/fees/reports?r=heads", title: "By fee head", body: "What each head brought in." },
      { href: "/app/fees/reports?r=dues", title: "Dues", body: "Who owes what, oldest first." },
      { href: "/app/fees/reports?r=scholarship", title: "Scholarships", body: "Concessions given this year." },
    ],
  },
  {
    title: "Exams",
    roles: ACADEMIC,
    items: [
      { href: "/app/exams", title: "Result ledgers", body: "Open an exam to see its ledger and report cards." },
      { href: "/app/exams/cas", title: "Continuous assessment", body: "CAS records across subjects." },
    ],
  },
  {
    title: "Admissions",
    roles: ACADEMIC,
    items: [
      { href: "/app/admissions", title: "Cycles and merit lists", body: "Stage counts, test scores and merit order per cycle." },
      { href: "/app/reports/enrollment", title: "Enrollment", body: "Active students by grade, section and gender, plus admissions and leavers by month." },
    ],
  },
  {
    title: "Transport",
    roles: LEADERS,
    items: [{ href: "/app/transport", title: "Routes and trips", body: "Trip history and late runs." }],
  },
  {
    title: "Staff",
    roles: LEADERS,
    items: [
      { href: "/app/staff", title: "Staff directory", body: "Everyone on the team and their status." },
      { href: "/app/leave", title: "Staff leave", body: "Requests and balances." },
    ],
  },
];

export function reportsFor(role: Role) {
  return AREAS.filter((a) => a.roles.includes(role)).map((a) => ({ title: a.title, items: a.items.filter((r) => !r.leaders || LEADERS.includes(role)) }));
}
