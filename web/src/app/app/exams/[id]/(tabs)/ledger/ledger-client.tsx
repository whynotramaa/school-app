"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, DataTable, EmptyState, SearchField } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { formatMark } from "@campus/core/grading";
import { exportLedger } from "../../../actions";

type Cell = { complete: boolean; absent: boolean; ng: boolean; total: number | null; letter: string; gpa: number | null };
type Row = { studentId: string; rollNo: number | null; name: string; cells: Record<string, Cell>; total: number | null; full: number; gpa: number | null; letter: string; ng: boolean; rank: number | null };

export function LedgerClient({ examId, sectionId, canExport, picker, subjects, rows }: { examId: string; sectionId: string; canExport: boolean; picker: React.ReactNode; subjects: { id: string; name: string }[]; rows: Row[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const shown = rows.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        {picker}
        <SearchField placeholder="Search students" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-56" />
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {canExport && <ExportButton action={exportLedger.bind(null, { examId, sectionId })} filename="marks-ledger" />}
          <Link href={`/app/exams/${examId}/report-cards?section=${sectionId}`} className="cp-btn cp-btn--secondary">Report cards</Link>
        </div>
      </div>
      <DataTable
        rows={shown}
        rowKey="studentId"
        pageSize={25}
        defaultSort={{ key: "rollNo", dir: "asc" }}
        onRowClick={(r: Row) => router.push(`/app/exams/${examId}/report-cards?section=${sectionId}&student=${r.studentId}`)}
        empty={<EmptyState module="exams" title="No students in this section" body="Students appear once they are enrolled for this year." />}
        columns={[
          { key: "rollNo", label: "Roll", sortable: true, width: 72 },
          { key: "name", label: "Student", sortable: true, render: (r: Row) => <span className="label1">{r.name}</span> },
          ...subjects.map((s) => ({
            key: s.id,
            label: s.name,
            align: "right" as const,
            render: (r: Row) => {
              const c = r.cells[s.id];
              if (!c) return <span className="text-ink-3">n/a</span>;
              if (c.absent) return <span className="text-error-text">Absent</span>;
              if (!c.complete) return <span className="text-ink-3">Pending</span>;
              return <span className={c.ng ? "text-error-text" : undefined}>{formatMark(c.total)} <span className="text-ink-3">{c.letter}</span></span>;
            },
          })),
          { key: "total", label: "Total", sortable: true, align: "right" as const, render: (r: Row) => (r.total == null ? "" : `${formatMark(r.total)}/${r.full}`) },
          { key: "gpa", label: "GPA", sortable: true, align: "right" as const, render: (r: Row) => (r.gpa == null ? <span className="text-ink-3">Pending</span> : <span className="cp-num label1">{r.gpa.toFixed(2)}</span>) },
          { key: "letter", label: "Grade", render: (r: Row) => (r.ng ? <Badge tone="error">NG</Badge> : r.letter) },
          { key: "rank", label: "Rank", sortable: true, align: "right" as const, render: (r: Row) => r.rank ?? "" },
        ]}
      />
    </div>
  );
}
