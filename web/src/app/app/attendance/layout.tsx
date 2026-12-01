import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { CLASSWORK, LEADERS, TEACHING } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

export default async function AttendanceLayout({ children }: LayoutProps<"/app/attendance">) {
  const ctx = await requireSchool([...TEACHING, "office"]);
  const tabs = [
    ...(ctx.roles.some((r) => CLASSWORK.includes(r)) ? [{ href: "/app/attendance", label: "Roll call", exact: true }] : []),
    ...(ctx.roles.some((r) => TEACHING.includes(r)) ? [{ href: "/app/attendance/reports", label: "Reports" }] : []),
    ...(ctx.role === "office" || LEADERS.includes(ctx.role) ? [{ href: "/app/attendance/staff", label: "Staff" }] : []),
  ];
  return (
    <>
      <PageHeader title="Attendance" subtitle="Everyone is present until you say otherwise." tabs={<SubNav items={tabs} />} />
      {children}
    </>
  );
}
