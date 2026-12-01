import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { FINANCE } from "@campus/core/roles";
import { requireYear } from "@/server/context";

const TABS = [
  { href: "/app/fees", label: "Overview", exact: true },
  { href: "/app/fees/invoices", label: "Invoices" },
  { href: "/app/fees/structure", label: "Structure" },
  { href: "/app/fees/refunds", label: "Refunds" },
  { href: "/app/fees/dues", label: "Dues" },
  { href: "/app/fees/reports", label: "Reports" },
];

export default async function FeesLayout({ children }: LayoutProps<"/app/fees">) {
  await requireYear(FINANCE);
  return (
    <>
      <PageHeader title="Fees" subtitle="Invoices, payments and receipts by Bikram Sambat month." tabs={<SubNav items={TABS} />} />
      {children}
    </>
  );
}
