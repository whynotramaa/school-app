import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { TEACHING } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

export default async function LeaveLayout({ children }: LayoutProps<"/app/leave">) {
  const ctx = await requireSchool();
  const tabs = [
    { href: "/app/leave", label: "Staff leave", exact: true },
    ...(TEACHING.includes(ctx.role) || ctx.role === "office" ? [{ href: "/app/leave/students", label: "Student leave" }] : []),
  ];
  return (
    <>
      <PageHeader title="Leave" subtitle="Requests, balances and approvals." tabs={tabs.length > 1 ? <SubNav items={tabs} /> : undefined} />
      {children}
    </>
  );
}
