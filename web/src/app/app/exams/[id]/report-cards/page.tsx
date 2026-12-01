import Link from "next/link";
import { Banner, EmptyState } from "@/campus";
import { PageBody, PageHeader } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadReportCards } from "../../data";
import { SectionPicker } from "../../section-picker";
import { PrintButton } from "./print-button";
import { ReportCard } from "./report-card";

const PRINT_CSS = `
@page { size: A4; margin: 12mm }
@media print {
  .web > .sticky, .web > .fixed, .rc-hide { display: none !important }
  .web { padding: 0 !important; background: white !important }
  .web > div { padding: 0 !important }
  main { border: 0 !important; box-shadow: none !important; min-height: 0 !important; background: white !important }
  .rc-sheet { break-after: page; margin: 0 !important; padding: 0 !important; box-shadow: none !important; max-width: none !important }
  .rc-sheet:last-child { break-after: auto }
}`;

export default async function ReportCardsPage({ params, searchParams }: PageProps<"/app/exams/[id]/report-cards">) {
  const { id } = await params;
  const ctx = await requireYear(TEACHING);
  const { examName, published, sections, sectionId, studentId, cards } = await loadReportCards(ctx, id, await searchParams);

  const header = (
    <div className="rc-hide">
      <PageHeader title="Report cards" subtitle={examName} back={{ href: `/app/exams/${id}/ledger`, label: "Ledger" }} actions={sectionId && <PrintButton label={studentId ? "Print report card" : "Print all"} />} />
    </div>
  );

  if (!sectionId) {
    return (
      <>
        {header}
        <PageBody>
          {sections.length === 0 ? (
            <div className="cp-card"><EmptyState module="exams" title="No report cards to show" body="Add grades to this exam in setup. Class teachers see their own section." /></div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sections.map((s) => (
                <li key={s.value}><Link href={`/app/exams/${id}/report-cards?section=${s.value}`} className="cp-card label1 block transition-colors hover:bg-hover">{s.label}</Link></li>
              ))}
            </ul>
          )}
        </PageBody>
      </>
    );
  }

  return (
    <>
      <style>{PRINT_CSS}</style>
      {header}
      <PageBody>
        <div className="rc-hide mb-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <SectionPicker value={sectionId} options={sections} />
            {studentId && <Link href={`/app/exams/${id}/report-cards?section=${sectionId}`} className="cp-btn cp-btn--secondary">Show whole section</Link>}
          </div>
          {!published && <Banner tone="warning" title="Results are not published">These cards are drafts until the exam is published.</Banner>}
        </div>
        {cards.length === 0 ? (
          <div className="cp-card"><EmptyState module="exams" title="No students in this section" body="Students appear once they are enrolled for this year." /></div>
        ) : (
          <div className="flex flex-col gap-8">
            {cards.map((card) => <ReportCard key={card.student.admissionNo} data={card} />)}
          </div>
        )}
      </PageBody>
    </>
  );
}
