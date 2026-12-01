import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { CyclesClient } from "./cycles-client";
import { loadCycles } from "./data";

export const metadata: Metadata = { title: "Admissions" };

export default async function AdmissionsPage() {
  const ctx = await requireYear(RECORDS);
  return (
    <>
      <PageHeader title="Admissions" subtitle="Main and +2 intakes, from first enquiry to a seat in a section." />
      <PageBody>
        <CyclesClient {...await loadCycles(ctx)} />
      </PageBody>
    </>
  );
}
