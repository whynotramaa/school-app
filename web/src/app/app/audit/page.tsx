import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { OWNERS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { AuditClient } from "./audit-client";
import { loadAudit } from "./data";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: PageProps<"/app/audit">) {
  const ctx = await requireSchool(OWNERS);
  return (
    <>
      <PageHeader title="Audit log" subtitle="Every change, approval, scan and booking across the school. Entries are never edited or removed." />
      <PageBody>
        <AuditClient {...await loadAudit(ctx, await searchParams)} />
      </PageBody>
    </>
  );
}
