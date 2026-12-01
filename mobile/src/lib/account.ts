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

export type Module = { section: string; href: string; label: string; icon: string; desc?: string };

const STUDENT_MODULES: Module[] = [
  { section: "My day", href: "/app/my/id-card", label: "ID card", icon: "idcard", desc: "Show at the gate" },
  { section: "My day", href: "/app/my/timetable", label: "Timetable", icon: "calendar", desc: "Periods, teachers" },
  { section: "My day", href: "/app/my/homework", label: "Homework", icon: "book", desc: "Due this week" },
  { section: "My day", href: "/app/my/diary", label: "Class diary", icon: "edit", desc: "Notes from class" },
  { section: "My day", href: "/app/my/bus", label: "My bus", icon: "bus", desc: "Route, live location" },
  { section: "Progress", href: "/app/my/attendance", label: "Attendance", icon: "clipboard", desc: "Present, absent" },
  { section: "Progress", href: "/app/my/results", label: "Results", icon: "award", desc: "Marks, report cards" },
  { section: "School", href: "/app/calendar", label: "Calendar", icon: "calendar", desc: "Holidays, events" },
  { section: "School", href: "/app/my/fees", label: "Fees", icon: "wallet", desc: "Dues, receipts" },
  { section: "School", href: "/app/my/leave", label: "Leave", icon: "leaf", desc: "Apply, track" },
  { section: "School", href: "/app/notices/gallery", label: "Gallery", icon: "image", desc: "Photos, albums" },
];

const describe = (keywords?: string) =>
  keywords
    ?.split(" ")
    .slice(0, 2)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(", ");

export function modulesFor(role: Role, roles: readonly Role[] = [role]): Module[] {
  const tab = ROLE_TAB[role].href;
  if (role === "student") return STUDENT_MODULES;
  return navFor(roles).flatMap((s) => s.items.filter((i) => i.href !== "/app" && i.href !== "/app/notices" && i.href !== tab).map((i) => ({ section: s.title ?? "", href: i.href, label: i.label, icon: i.icon, desc: describe(i.keywords) })));
}
