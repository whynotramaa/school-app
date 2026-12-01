import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { ACADEMIC, TEACHING } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

export default async function TimetableLayout({ children }: LayoutProps<"/app/timetable">) {
  const ctx = await requireSchool(TEACHING);
  const tabs = ACADEMIC.includes(ctx.role)
    ? [
        { href: "/app/timetable", label: "Weekly timetable", exact: true },
        { href: "/app/timetable/substitutions", label: "Substitutions" },
      ]
    : null;
  return (
    <>
      <PageHeader title="Timetable" subtitle="Sunday to Friday, period by period." tabs={tabs && <SubNav items={tabs} />} />
      {children}
    </>
  );
}
