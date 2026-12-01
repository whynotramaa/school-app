import type { Metadata } from "next";
import { Banner, EmptyState } from "@/campus";
import { PageBody, PageHeader } from "@/components/kit/page";
import { ID_CARD_LIGHT_CSS, idCardLightHtml } from "@campus/core/id-card";
import { RECORDS } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadIdCards } from "../data";
import { SectionPicker } from "../../exams/section-picker";
import { PrintButton } from "../print-button";
import { PRINT_CSS } from "../print-css";

export const metadata: Metadata = { title: "ID cards" };

const PER_PAGE = 10;

export default async function IdCardsPage({ searchParams }: PageProps<"/app/certificates/id-cards">) {
  const ctx = await requireYear(RECORDS);
  const { sectionId, options, school, cards } = await loadIdCards(ctx, await searchParams);
  const pages = Array.from({ length: Math.ceil(cards.length / PER_PAGE) }, (_, i) => cards.slice(i * PER_PAGE, (i + 1) * PER_PAGE));
  return (
    <>
      <style>{`@page { size: A4; margin: 0 }${PRINT_CSS}${ID_CARD_LIGHT_CSS}`}</style>
      <div className="rc-hide">
        <PageBody>
          <div className="mb-8 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionPicker value={sectionId} options={options} />
              {cards.length > 0 && <PrintButton label={`Print ${cards.length} cards`} />}
            </div>
            {cards.some((c) => !c.photoUrl) && <Banner tone="warning" title="Some students have no photo">Add photos on each student&apos;s page. Their cards print with a blank photo box.</Banner>}
          </div>
        </PageBody>
      </div>
      {cards.length === 0 ? (
        <div className="rc-hide mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="cp-card"><EmptyState module="academics" title="No students to print" body="Pick a section with enrolled students." /></div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-8 pb-10">
          {pages.map((page, n) => (
            <section key={n} className="rc-sheet grid h-[297mm] w-[210mm] shrink-0 grid-cols-[repeat(2,85.6mm)] grid-rows-[repeat(5,54mm)] content-center justify-center gap-[2mm] bg-white p-[8mm] shadow-[var(--shadow-card)]">
              {page.map((c) => (
                <div key={c.id} dangerouslySetInnerHTML={{ __html: idCardLightHtml(school, c) }} />
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
