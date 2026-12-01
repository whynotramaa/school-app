import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

export default async function NoticesLayout({ children }: LayoutProps<"/app/notices">) {
  const ctx = await requireSchool();
  const tabs = [
    { href: "/app/notices", label: "Circulars", exact: true },
    ...(RECORDS.includes(ctx.role) ? [{ href: "/app/notices/consent", label: "Consent slips" }] : []),
    { href: "/app/notices/gallery", label: "Gallery" },
  ];
  return (
    <>
      <PageHeader title="Notices" subtitle="Circulars, consent slips and event photos for parents and staff." tabs={<SubNav items={tabs} />} />
      {children}
    </>
  );
}
