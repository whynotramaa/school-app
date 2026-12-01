import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

const TABS = [
  { href: "/app/certificates", label: "Register", exact: true },
  { href: "/app/certificates/issue", label: "Issue certificate" },
  { href: "/app/certificates/id-cards", label: "ID cards" },
];

export default async function CertificatesLayout({ children }: LayoutProps<"/app/certificates">) {
  await requireSchool(RECORDS);
  return (
    <>
      <div className="rc-hide">
        <PageHeader title="Certificates" subtitle="Issue certificates, keep the register and print ID cards." tabs={<SubNav items={TABS} />} />
      </div>
      {children}
    </>
  );
}
