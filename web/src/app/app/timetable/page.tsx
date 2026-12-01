import { PageBody } from "@/components/kit/page";
import { EmptyState } from "@/campus";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadTimetable } from "./data";
import { TimetableGrid } from "./timetable-grid";

export default async function TimetablePage({ searchParams }: PageProps<"/app/timetable">) {
  const ctx = await requireYear(TEACHING);
  const data = await loadTimetable(ctx, await searchParams);
  if (!data) {
    return (
      <PageBody>
        <div className="cp-card">
          <EmptyState module="timetable" title="Timetable needs a bell schedule and sections" body="Add periods and sections in school setup, then come back to fill the week." />
        </div>
      </PageBody>
    );
  }
  return (
    <PageBody>
      <TimetableGrid {...data} />
    </PageBody>
  );
}
