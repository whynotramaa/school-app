import { PageBody } from "@/components/kit/page";
import { EmptyState } from "@/campus";
import { ACADEMIC, TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadLedgerView } from "../../../data";
import { SectionPicker } from "../../../section-picker";
import { LedgerClient } from "./ledger-client";

export default async function LedgerPage({ params, searchParams }: PageProps<"/app/exams/[id]/ledger">) {
  const { id } = await params;
  const ctx = await requireYear(TEACHING);
  const data = await loadLedgerView(ctx, id, await searchParams);
  if (!data) {
    return (
      <PageBody>
        <div className="cp-card">
          <EmptyState module="exams" title="No ledger to show" body={ACADEMIC.includes(ctx.role) ? "Add grades to this exam in setup to see its ledger." : "The ledger shows sections where you are the class teacher."} />
        </div>
      </PageBody>
    );
  }
  const { sections, ...rest } = data;
  return (
    <PageBody>
      <LedgerClient {...rest} picker={<SectionPicker value={data.sectionId} options={sections} />} />
    </PageBody>
  );
}
