"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Banner, Button, Chip, DataTable, EmptyState, SearchField, Select, StatusPill } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { bsToAd } from "@campus/core/bs";
import { displayStatus, MONTH_OPTIONS, type InvoiceStatus } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { exportInvoices, generateMonth } from "../../actions";

type Row = {
  id: string;
  number: number;
  student: string;
  admissionNo: string;
  gradeId: string | null;
  section: string | null;
  bsMonth: number;
  dueOn: string;
  total: number;
  paid: number;
  status: InvoiceStatus;
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "due", label: "Due" },
  { key: "overdue", label: "Overdue" },
  { key: "partial", label: "Partial" },
  { key: "paid", label: "Paid" },
  { key: "void", label: "Void" },
] as const;

export function InvoicesClient({ rows, month, today, bsYear, currentMonth, grades }: { rows: Row[]; month: number; today: string; bsYear: number; currentMonth: number; grades: { value: string; label: string }[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [gradeId, setGradeId] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genMonth, setGenMonth] = useState(String(month || currentMonth));

  const withStatus = useMemo(() => rows.map((r) => ({ ...r, display: displayStatus(r.status, r.dueOn, today) })), [rows, today]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withStatus.filter(
      (r) => (filter === "all" || r.display.key === filter) && (!gradeId || r.gradeId === gradeId) && (!q || r.student.toLowerCase().includes(q) || r.admissionNo.toLowerCase().includes(q) || String(r.number) === q),
    );
  }, [withStatus, query, filter, gradeId]);
  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, f.key === "all" ? withStatus.length : withStatus.filter((r) => r.display.key === f.key).length]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search student, admission no. or invoice no." value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <Select
          aria-label="BS month"
          value={String(month || "all")}
          onChange={(e) => router.push(`/app/fees/invoices?month=${e.target.value}`)}
          options={[{ value: "all", label: "All months" }, ...MONTH_OPTIONS]}
          className="w-40"
        />
        <Select aria-label="Grade" value={gradeId} onChange={(e) => setGradeId(e.target.value)} placeholder="All grades" options={grades} className="w-40" />
        <ExportButton action={() => exportInvoices({ month })} filename="invoices" />
        <Button icon="plus" onClick={() => setGenerating(true)}>Generate invoices</Button>
      </div>
      <div className="cp-chips">
        {FILTERS.map((f) => (
          <Chip key={f.key} selected={filter === f.key} count={counts[f.key]} onClick={() => setFilter(f.key)}>{f.label}</Chip>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState
            module="fees"
            title={month ? `No invoices for ${MONTH_OPTIONS[month - 1].label} yet` : "No invoices yet"}
            body="Generate invoices to bill every active student from the fee structure, transport and concessions."
            action={<Button icon="plus" onClick={() => setGenerating(true)}>Generate invoices</Button>}
          />
        </div>
      ) : (
        <DataTable
          rows={filtered}
          pageSize={25}
          onRowClick={(r: Row) => router.push(`/app/fees/invoices/${r.id}`)}
          empty={query ? `No invoices match “${query}”.` : "No invoices in this view."}
          columns={[
            { key: "number", label: "No.", sortable: true, width: 80, render: (r: Row) => <span className="cp-num">{r.number}</span> },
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
            { key: "bsMonth", label: "Month", sortable: true, render: (r: Row) => MONTH_OPTIONS[r.bsMonth - 1].label },
            { key: "dueOn", label: "Due", sortable: true, render: (r: Row) => r.dueOn },
            { key: "total", label: "Total", sortable: true, align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.total)}</span> },
            { key: "paid", label: "Paid", sortable: true, align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.paid)}</span> },
            { key: "status", label: "Status", render: (r: (typeof withStatus)[number]) => <StatusPill status={r.display.pill}>{r.display.label}</StatusPill> },
          ]}
        />
      )}
      {generating && (
        <FormDialog
          open
          onOpenChange={setGenerating}
          title="Generate invoices"
          description="Bills every active student for the month. Students who already have an invoice for it are skipped."
          submitLabel="Generate"
          action={generateMonth}
          onDone={(r) => {
            router.push(`/app/fees/invoices?month=${genMonth}`);
            router.refresh();
            notifyResult(r);
          }}
        >
          {(errors) => (
            <>
              <Banner tone="info">Concessions and transport fees are applied automatically. Invoices are for BS year {bsYear}.</Banner>
              <Select name="bsMonth" label="BS month" value={genMonth} onChange={(e) => setGenMonth(e.target.value)} options={MONTH_OPTIONS} error={errors.bsMonth} />
              <BsDateField key={genMonth} name="dueOn" label="Due date" defaultValue={bsToAd({ year: bsYear, month: Number(genMonth), day: 15 })} error={errors.dueOn} required />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}

function notifyResult(r: { created: number; skipped: number }) {
  toast.success(r.created ? `${r.created} invoices created${r.skipped ? `, ${r.skipped} skipped` : ""}` : "Nothing new to bill. Every student already has an invoice or no fees apply.");
}
