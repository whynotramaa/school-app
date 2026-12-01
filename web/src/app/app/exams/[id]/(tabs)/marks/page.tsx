import Link from "next/link";
import { Banner, EmptyState, Icon, StatusPill } from "@/campus";
import { PageBody } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadMarksIndex } from "../../../data";

export default async function MarksPage({ params }: PageProps<"/app/exams/[id]/marks">) {
  const { id } = await params;
  const ctx = await requireYear(TEACHING);
  const { status, academic, groups } = await loadMarksIndex(ctx, id);
  if (!groups.length) {
    return (
      <PageBody>
        <div className="cp-card">
          <EmptyState module="exams" title="No subjects for you in this exam" body={academic ? "Add grades to the exam in setup first." : "Marks entry shows the sections and subjects you teach. Ask the coordinator to assign them."} />
        </div>
      </PageBody>
    );
  }
  return (
    <PageBody>
      {status === "draft" && <div className="mb-8"><Banner tone="info" title="Marks entry has not opened">You can look at the sheets, but marks can't be saved until the coordinator opens marks entry.</Banner></div>}
      {(status === "locked" || status === "published") && <div className="mb-8"><Banner tone="info" title="Marks are locked">Sheets are read-only.</Banner></div>}
      <div className="flex flex-col gap-10">
        {groups.map(({ section, sheets }) => (
          <section key={section.id}>
            <h2 className="title2 mb-4">{section.label}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sheets.map((sheet) => (
                <li key={sheet.id}>
                  <Link href={`/app/exams/${id}/marks/${sheet.id}?section=${section.id}`} className="cp-card flex h-full flex-col gap-4 transition-colors hover:bg-hover">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="label1">{sheet.name}</div>
                        <div className="body3 text-ink-3">Theory {sheet.theoryFull}{sheet.practicalFull > 0 ? ` · Practical ${sheet.practicalFull}` : ""}</div>
                      </div>
                      {sheet.locked ? <Icon name="lock" size={16} /> : null}
                    </div>
                    <StatusPill status={sheet.total > 0 && sheet.entered >= sheet.total ? "approved" : sheet.entered > 0 ? "pending" : "not-started"}>{sheet.entered} of {sheet.total} entered</StatusPill>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageBody>
  );
}
