import Link from "next/link";
import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

const TABS = [
  { href: "/app/transport", label: "Live board", exact: true },
  { href: "/app/transport/routes", label: "Routes" },
  { href: "/app/transport/buses", label: "Vehicles" },
  { href: "/app/transport/assignments", label: "Assignments" },
  { href: "/app/transport/reports", label: "Reports" },
];

export default async function TransportLayout({ children }: LayoutProps<"/app/transport">) {
  await requireSchool(TRANSPORT);
  return (
    <>
      <PageHeader
        title="Transport"
        subtitle="Buses, vans, routes, stops and today's trips."
        actions={<Link href="/app/driver" className="cp-btn cp-btn--secondary">Driver view</Link>}
        tabs={<SubNav items={TABS} />}
      />
      {children}
    </>
  );
}
