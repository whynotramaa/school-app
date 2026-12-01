import { Banner } from "@/campus";
import { PageBody } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadMarksSheet } from "../../../../data";
import { MarksGrid } from "./marks-grid";

export default async function MarksSheetPage({ params, searchParams }: PageProps<"/app/exams/[id]/marks/[subjectId]">) {
  const { id, subjectId } = await params;
  const ctx = await requireYear(TEACHING);
  const { title, status, locked, ...sheet } = await loadMarksSheet(ctx, id, subjectId, await searchParams);
  return (
    <PageBody>
      <div className="mb-8">
        <h2 className="title2">{title}</h2>
        <p className="body2 mt-1 text-ink-2">Enter or arrow between cells. Marks save as you leave each cell.</p>
      </div>
      {sheet.readOnly && (
        <div className="mb-8">
          <Banner tone="info" title={locked || status !== "marks_open" ? "This sheet is locked" : "Marks entry is closed"}>
            {status === "draft" ? "The coordinator hasn't opened marks entry yet." : "Ask the coordinator to unlock it if something needs fixing."}
          </Banner>
        </div>
      )}
      <MarksGrid {...sheet} />
    </PageBody>
  );
}
