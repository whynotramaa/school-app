"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, DataTable, EmptyState, SearchField } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { useAction } from "@/components/kit/use-action";
import { formatBs, todayIso } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { exportReport, sendReminders } from "../../actions";

type Row = { studentId: string; student: string; admissionNo: string; section: string | null; outstanding: number; invoiceCount: number; overdue: number; oldestDue: string; guardian: string | null; phone: string | null; emails: number };

export function DuesClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const remind = useAction(sendReminders, {
    onSuccess: ({ queued, noEmail }) => toast.success(`${queued} reminders queued${noEmail ? `. ${noEmail} students have no guardian email` : ""}`),
  });
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => !q || r.student.toLowerCase().includes(q) || r.admissionNo.toLowerCase().includes(q) || r.guardian?.toLowerCase().includes(q));
  }, [rows, query]);
  const overdueIds = rows.filter((r) => r.overdue > 0).map((r) => r.studentId);
  const today = todayIso();

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState module="fees" title="Nothing outstanding" body="Every issued invoice is paid. Students who owe fees will appear here with their guardian's contact." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search student or guardian" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <ExportButton action={() => exportReport({ kind: "dues", from: today, to: today })} filename="dues" />
        <Button icon="send" variant="secondary" loading={remind.pending} disabled={!overdueIds.length} onClick={() => remind.run({ studentIds: overdueIds })}>
          Remind all overdue
        </Button>
      </div>
      <DataTable
        rows={filtered}
        rowKey="studentId"
        pageSize={25}
        selectable
        bulkActions={[{ label: "Send reminder", icon: "send", onClick: (ids: string[]) => remind.run({ studentIds: ids }) }]}
        onRowClick={(r: Row) => router.push(`/app/students/${r.studentId}`)}
        empty={`No students match “${query}”.`}
        columns={[
          {
            key: "student",
            label: "Student",
            sortable: true,
            render: (r: Row) => (
              <span>
                <span className="label1 block">{r.student}</span>
                <span className="body3 mt-0.5 block text-ink-3">{[r.section, r.admissionNo].filter(Boolean).join(" · ")}</span>
              </span>
            ),
          },
          {
            key: "guardian",
            label: "Guardian",
            render: (r: Row) => (
              <span>
                <span className="block">{r.guardian ?? "—"}</span>
                {r.phone && <span className="body3 cp-num text-ink-2">{r.phone}</span>}
              </span>
            ),
          },
          { key: "oldestDue", label: "Oldest due", sortable: true, render: (r: Row) => formatBs(r.oldestDue) },
          { key: "overdue", label: "Months overdue", sortable: true, align: "right", render: (r: Row) => <span className="cp-num">{r.overdue}</span> },
          { key: "outstanding", label: "Outstanding", sortable: true, align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.outstanding)}</span> },
        ]}
      />
    </div>
  );
}
