import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { INTAKE_LABEL } from "@campus/core/admissions";
import { formatBs } from "@campus/core/bs";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadCycleHeader } from "../../data";

export default async function CycleLayout({ children, params }: LayoutProps<"/app/admissions/[id]">) {
  const ctx = await requireSchool(RECORDS);
  const { id } = await params;
  const cycle = await loadCycleHeader(ctx, id);
  const tabs = [
    { href: `/app/admissions/${id}`, label: "Applications", exact: true },
    { href: `/app/admissions/${id}/merit`, label: "Merit list" },
  ];
  return (
    <>
      <PageHeader
        title={cycle.name}
        subtitle={`${INTAKE_LABEL[cycle.intake]} · ${formatBs(cycle.opensOn)} to ${formatBs(cycle.closesOn)}${cycle.seats ? ` · ${cycle.seats} seats` : ""}`}
        back={{ href: "/app/admissions", label: "Admissions" }}
        tabs={<SubNav items={tabs} />}
      />
      {children}
    </>
  );
}
