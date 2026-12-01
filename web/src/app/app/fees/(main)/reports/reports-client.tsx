"use client";

import { useRouter } from "next/navigation";
import { Banner, DataTable, EmptyState, SegmentedControl } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { formatPaisa } from "@campus/core/money";
import type { Report, ReportKind } from "@/server/fees";
import { exportReport } from "../../actions";

const OPTIONS: { value: ReportKind; label: string }[] = [
  { value: "daybook", label: "Day book" },
  { value: "methods", label: "By method" },
  { value: "heads", label: "By head" },
  { value: "dues", label: "Dues" },
  { value: "scholarship", label: "Scholarships" },
];

type Row = Report["rows"][number];

export function ReportsClient({ kind, from, to, report }: { kind: ReportKind; from: string; to: string; report: Report }) {
  const router = useRouter();
  const ranged = kind === "daybook" || kind === "methods" || kind === "heads";
  const go = (next: { r?: string; from?: string; to?: string }) => router.push(`/app/fees/reports?${new URLSearchParams({ r: kind, from, to, ...next })}`);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
        <SegmentedControl options={OPTIONS} value={kind} onChange={(v) => go({ r: v })} label="Report" />
        {ranged && (
          <>
            <BsDateField key={`from${from}`} name="from" label="From" defaultValue={from} required onChange={(v) => go({ from: v })} />
            <BsDateField key={`to${to}`} name="to" label="To" defaultValue={to} required onChange={(v) => go({ to: v })} />
          </>
        )}
        <div className="ml-auto">
          <ExportButton action={() => exportReport({ kind, from, to })} filename={report.title.toLowerCase().replaceAll(" ", "-")} />
        </div>
      </div>
      {report.summary && <Banner tone="info">{report.summary}</Banner>}
      {report.rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="fees" title="Nothing to show" body={ranged ? "No records in this date range. Try a wider range." : "No records yet."} />
        </div>
      ) : (
        <DataTable
          rows={report.rows}
          pageSize={25}
          columns={report.columns.map((c) => ({
            key: c.key,
            label: c.header,
            align: c.align,
            render: (r: Row) => (c.money && typeof r[c.key] === "number" ? <span className="cp-num">{formatPaisa(r[c.key] as number)}</span> : <span className={c.align ? "cp-num" : undefined}>{r[c.key] ?? ""}</span>),
          }))}
        />
      )}
    </div>
  );
}
