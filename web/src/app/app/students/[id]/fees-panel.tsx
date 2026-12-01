import Link from "next/link";
import { StatusPill } from "@/campus";
import { formatPaisa } from "@campus/core/money";
import type { Ctx } from "@/server/context";
import { studentFees } from "@/server/student-records";

export async function FeesPanel({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  const { owing, invoices: recent } = await studentFees(ctx, studentId);
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="title2">Fees</h2>
        <p className="body2 text-ink-2">
          Outstanding <span className="label1 cp-num text-ink">{formatPaisa(owing)}</span>
        </p>
      </div>
      {recent.length === 0 ? (
        <div className="cp-card body2 p-6 text-center text-ink-2">No invoices yet. They appear here once the month is billed.</div>
      ) : (
        <div className="cp-card flex flex-col p-0">
          {recent.map((inv) => {
            const { status } = inv;
            return (
              <Link key={inv.id} href={`/app/fees/invoices/${inv.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-6 py-4 transition-colors last:border-b-0 hover:bg-hover">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="label1">Invoice {inv.number}</p>
                  <p className="body3 mt-1 text-ink-3">{inv.period}</p>
                </div>
                <span className="body2 cp-num">{formatPaisa(inv.total)}</span>
                <StatusPill status={status.pill}>{status.label}</StatusPill>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
