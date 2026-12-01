import Link from "next/link";
import { ACADEMIC } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { studentResults } from "@/server/student-records";

export async function ResultsPanel({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  const results = await studentResults(ctx, studentId);
  if (!results) return null;
  return (
    <section>
      <h2 className="title2 mb-4">Results</h2>
      {results.length === 0 ? (
        <div className="cp-card body2 p-6 text-center text-ink-2">No published results yet. They appear here after an exam is published.</div>
      ) : (
        <div className="cp-card flex flex-col gap-8">
          <div className="flex h-40 items-end gap-4" role="img" aria-label="GPA across published exams">
            {results.map(({ exam, overall, rank }) => (
              <div key={exam.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <span className="label2 cp-num">{overall.gpa?.toFixed(2)}</span>
                <div className={`w-full max-w-16 rounded-t-lg ${overall.ng ? "bg-error" : "bg-brand"}`} style={{ height: `${Math.max(((overall.gpa ?? 0) / 4) * 100, 4)}%` }} />
                <span className="body3 w-full truncate text-center text-ink-3" title={exam.name}>{exam.name}</span>
              </div>
            ))}
          </div>
          <ul className="flex flex-col">
            {[...results].reverse().map(({ exam, overall, rank }) => (
              <li key={exam.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
                <span className="label1 min-w-0 flex-1 basis-40">{exam.name}</span>
                <span className="body2 cp-num">GPA {overall.gpa?.toFixed(2)}</span>
                <span className="body2">{overall.letter}</span>
                <span className="body2 text-ink-2">{rank ? `Rank ${rank}` : "Not ranked"}</span>
                {ACADEMIC.includes(ctx.role) && <Link href={`/app/exams/${exam.id}/report-cards?section=${exam.sectionId}&student=${studentId}`} className="label2 text-brand-text hover:underline">Report card</Link>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
