import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadConsentForms } from "../data";
import { ConsentClient } from "./consent-client";

export const metadata: Metadata = { title: "Consent slips" };

export default async function ConsentPage() {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <ConsentClient {...await loadConsentForms(ctx)} />
    </PageBody>
  );
}
