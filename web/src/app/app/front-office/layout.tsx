import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

const TABS = [
  { href: "/app/front-office", label: "Visitors", exact: true },
  { href: "/app/front-office/gate-passes", label: "Gate passes" },
  { href: "/app/front-office/infirmary", label: "Infirmary" },
];

export default async function FrontOfficeLayout({ children }: LayoutProps<"/app/front-office">) {
  const ctx = await requireSchool([...RECORDS, "teacher"]);
  const full = RECORDS.includes(ctx.role);
  return (
    <>
      <PageHeader
        title="Front office"
        subtitle="Visitors, early leave and the infirmary."
        tabs={<SubNav items={full ? TABS : TABS.slice(1, 2)} />}
      />
      {children}
    </>
  );
}
