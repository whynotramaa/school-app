import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadConsentForm } from "../../data";
import { ConsentDetailClient } from "./detail-client";

export const metadata: Metadata = { title: "Consent slip" };

export default async function ConsentDetailPage({ params }: PageProps<"/app/notices/consent/[id]">) {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <ConsentDetailClient {...await loadConsentForm(ctx, (await params).id)} />
    </PageBody>
  );
}
