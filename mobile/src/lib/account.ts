import { createContext, use } from "react";
import { navFor } from "@campus/core/nav";
import type { Role } from "@campus/core/roles";
import type { Output, Proc } from "./rpc";

export type Account = Output<"account.state">;
export type School = Account & { role: Role; school: NonNullable<Account["school"]> };

export const AccountContext = createContext<School | null>(null);

export function useSchool() {
  const value = use(AccountContext);
  if (!value) throw new Error("useSchool outside the app");
  return value;
}

export function useCan() {
  const { roles, can } = useSchool();
  return (what: Proc | readonly Role[]) => (typeof what === "string" ? can.includes(what) : what.some((r) => (roles as readonly string[]).includes(r)));
}

export const ROLE_TAB: Record<Role, { label: string; icon: string; href: string }> = {
  student: { label: "Class", icon: "cap", href: "/app/classroom" },
  teacher: { label: "Classes", icon: "cap", href: "/app/classroom" },
  coordinator: { label: "Classes", icon: "cap", href: "/app/classroom" },
  principal: { label: "Setup", icon: "settings", href: "/app/setup" },
  owner: { label: "Audit", icon: "eye", href: "/app/audit" },
  accountant: { label: "Fees", icon: "wallet", href: "/app/fees" },
  office: { label: "Desk", icon: "shield", href: "/app/front-office" },
  transport: { label: "Fleet", icon: "bus", href: "/app/transport" },
  driver: { label: "Trips", icon: "bus", href: "/app/driver" },
};

export type Module = { section: string; href: string; label: string; icon: string; keywords?: string };

const STUDENT_MODULES: Module[] = [
  { section: "Every day", href: "/app/my/timetable", label: "Timetable", icon: "timetable" },
  { section: "Every day", href: "/app/my/homework", label: "Homework", icon: "book" },
  { section: "Every day", href: "/app/my/diary", label: "Class diary", icon: "diary" },
  { section: "Every day", href: "/app/my/bus", label: "My bus", icon: "bus" },
  { section: "My record", href: "/app/my/attendance", label: "Attendance", icon: "clipboard" },
  { section: "My record", href: "/app/my/results", label: "Results", icon: "award" },
  { section: "My record", href: "/app/my/fees", label: "Fees", icon: "wallet" },
  { section: "My record", href: "/app/my/leave", label: "Leave", icon: "leaf" },
  { section: "School", href: "/app/calendar", label: "Calendar", icon: "calendar" },
  { section: "School", href: "/app/notices/gallery", label: "Gallery", icon: "gallery" },
];

const GLYPH: Record<string, string> = {
  "/app/attendance/staff": "tick",
  "/app/timetable": "timetable",
  "/app/leave/students": "away",
  "/app/messages/ptm": "meeting",
  "/app/certificates": "certificate",
};

const SHELF: Record<string, string> = { Daily: "School day", Academics: "School day", People: "People", Community: "People" };

export function modulesFor(role: Role, roles: readonly Role[] = [role]): Module[] {
  if (role === "student") return STUDENT_MODULES;
  const elsewhere = ["/app", "/app/notices", ROLE_TAB[role].href];
  const modules = navFor(roles).flatMap((s) => s.items.filter((i) => !elsewhere.includes(i.href)).map((i) => ({ section: i.href === "/app/transport" ? "Office" : (SHELF[s.title ?? ""] ?? "Office"), href: i.href, label: i.label, icon: GLYPH[i.href] ?? i.icon, keywords: i.keywords })));
  return ["School day", "People", "Office"].flatMap((shelf) => modules.filter((m) => m.section === shelf));
}
