"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState, Select, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { formatBsDateTime } from "@campus/core/time";
import type { AuditFilters, Change } from "@/server/audit-log";
import { exportAudit } from "./actions";

type Row = { id: string; at: string; actor: string | null; entity: string; entityId: string; action: string; changes: Change[] };
type Options = { entities: string[]; actions: string[]; actors: { value: string; label: string }[] };

function Changes({ changes }: { changes: Change[] }) {
  const [open, setOpen] = useState(false);
  if (!changes.length) return <span className="body3 text-ink-3">No field changes</span>;
  return (
    <div className="min-w-56">
      <button type="button" className="label2 text-ink-2 hover:text-ink" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide" : "Show"} {changes.length} {changes.length === 1 ? "change" : "changes"}
      </button>
      {open && (
        <dl className="mt-3 flex flex-col gap-2">
          {changes.map((c) => (
            <div key={c.key} className="body3">
              <dt className="label2 text-ink-2">{c.key}</dt>
              <dd className="break-words text-ink-3"><span className="line-through">{c.from}</span> {"->"} <span className="text-ink">{c.to}</span></dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

const named = (list: string[]) => [{ value: "", label: "All" }, ...list.map((v) => ({ value: v, label: v }))];

export function AuditClient({ filters, page, pageSize, total, rows, options }: { filters: AuditFilters; page: number; pageSize: number; total: number; rows: Row[]; options: Options }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q);
  const go = (next: Partial<AuditFilters> & { page?: number }) => {
    const merged = { ...filters, ...next };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, String(v));
    router.push(`/app/audit?${params}`);
  };
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <Select label="Entity" value={filters.entity} options={named(options.entities)} onChange={(e) => go({ entity: e.target.value, page: 1 })} />
        <Select label="Actor" value={filters.actor} options={[{ value: "", label: "Anyone" }, ...options.actors]} onChange={(e) => go({ actor: e.target.value, page: 1 })} />
        <Select label="Action" value={filters.action} options={named(options.actions)} onChange={(e) => go({ action: e.target.value, page: 1 })} />
        <BsDateField key={`from${filters.from}`} name="from" label="From" defaultValue={filters.from} onChange={(v) => go({ from: v, page: 1 })} />
        <BsDateField key={`to${filters.to}`} name="to" label="To" defaultValue={filters.to} onChange={(v) => go({ to: v, page: 1 })} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim(), page: 1 });
          }}
        >
          <TextField label="Entity id" icon="search" placeholder="Paste an id or part of one" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="body2 text-ink-2">{total.toLocaleString("en-IN")} {total === 1 ? "entry" : "entries"}</p>
        <div className="flex flex-wrap items-center gap-3">
          {filtered && <Button variant="ghost" onClick={() => router.push("/app/audit")}>Clear filters</Button>}
          <ExportButton action={() => exportAudit(filters)} filename="audit-log" />
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="cp-card"><EmptyState module="academics" title="No entries" body={filtered ? "Nothing matches these filters. Widen the dates or clear a filter." : "Changes to marks, fees, attendance and records are recorded here."} /></div>
      ) : (
        <DataTable
          rows={rows}
          rowKey="id"
          pageSize={pageSize}
          columns={[
            {
              key: "at",
              label: "Time",
              render: (r: Row) => {
                const t = formatBsDateTime(r.at);
                return <span className="whitespace-nowrap">{t.date}<span className="body3 block text-ink-3">{t.time}</span></span>;
              },
            },
            { key: "actor", label: "Actor", render: (r: Row) => r.actor ?? "System" },
            { key: "entity", label: "Entity", render: (r: Row) => <span>{r.entity}<span className="body3 block max-w-48 truncate text-ink-3" title={r.entityId}>{r.entityId}</span></span> },
            { key: "action", label: "Action" },
            { key: "changes", label: "Changes", render: (r: Row) => <Changes changes={r.changes} /> },
          ]}
        />
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <Button variant="secondary" icon="chevron-left" disabled={page <= 1} onClick={() => go({ page: page - 1 })}>Previous</Button>
          <span className="body2 text-ink-2">Page {page} of {pages}</span>
          <Button variant="secondary" iconRight="chevron-right" disabled={page >= pages} onClick={() => go({ page: page + 1 })}>Next</Button>
        </div>
      )}
    </div>
  );
}
