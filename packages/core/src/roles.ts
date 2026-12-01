import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, memberAc, ownerAc } from "better-auth/plugins/organization/access";

export const ROLES = {
  owner: "Owner",
  principal: "Principal",
  coordinator: "Coordinator",
  accountant: "Accountant",
  office: "Front office",
  teacher: "Teacher",
  transport: "Transport manager",
  driver: "Driver",
  student: "Student",
} as const;

export type Role = keyof typeof ROLES;
export const ROLE_KEYS = Object.keys(ROLES) as Role[];
export const STAFF_ROLES = ROLE_KEYS.filter((r) => r !== "student");

export const ac = createAccessControl(defaultStatements);

export const roles = {
  owner: ac.newRole(ownerAc.statements),
  principal: ac.newRole(adminAc.statements),
  coordinator: ac.newRole(memberAc.statements),
  accountant: ac.newRole(memberAc.statements),
  office: ac.newRole(memberAc.statements),
  teacher: ac.newRole(memberAc.statements),
  transport: ac.newRole(memberAc.statements),
  driver: ac.newRole(memberAc.statements),
  student: ac.newRole(memberAc.statements),
};

export const LEADERS: Role[] = ["owner", "principal"];
export const ACADEMIC: Role[] = ["owner", "principal", "coordinator"];
export const FINANCE: Role[] = ["owner", "principal", "accountant"];
export const RECORDS: Role[] = ["owner", "principal", "coordinator", "office"];
export const TEACHING: Role[] = ["owner", "principal", "coordinator", "teacher"];
export const CLASSWORK: Role[] = ["coordinator", "teacher"];
export const TRANSPORT: Role[] = ["owner", "principal", "transport"];
export const DRIVING: Role[] = ["driver"];
export const STUDENTS: Role[] = ["student"];
export const CLASSROOM: Role[] = [...CLASSWORK, "student"];

export const roleOptions = (isOwner: boolean) => STAFF_ROLES.filter((r) => isOwner || (r !== "owner" && r !== "principal")).map((r) => ({ value: r, label: ROLES[r] }));

export const parseRoles = (value: string | null | undefined): Role[] => (value ?? "").split(",").map((r) => r.trim()).filter((r): r is Role => r in ROLES);
export const joinRoles = (role: Role, alsoTeaches: boolean) => (alsoTeaches && (role === "owner" || role === "principal") ? `${role},teacher` : role);
