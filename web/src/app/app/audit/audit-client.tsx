"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Chip, EmptyState, Icon, Select, Tag, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { Dialog } from "@/components/kit/dialog";
import { ExportButton } from "@/components/kit/export-button";
import { formatBsDateTime } from "@campus/core/time";
import { AUDIT_CATEGORIES, actionLabel, actionTone, entityCategory, entityLabel, type AuditCategory } from "@campus/core/audit";
import type { AuditFilters, AuditSort, Change } from "@/server/audit-log";
import { exportAudit } from "./actions";

type Row = { id: string; at: string; actor: string | null; actorRole: string | null; entity: string; entityId: string; action: string; target: string | null; via: string | null; created: boolean; changes: Change[] };
type Options = { entities: string[]; actions: string[]; actors: { value: string; label: string }[]; counts: { entity: string; n: number }[] };

const field = (key: string) => {
  const t = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function ActionBadge({ action }: { action: string }) {
  const tone = actionTone(action);
  return tone ? <Badge tone={tone}>{actionLabel(action)}</Badge> : <Badge>{actionLabel(action)}</Badge>;
}

function CategoryTag({ entity }: { entity: string }) {
  const c = entityCategory(entity);
  return c ? <Tag module={AUDIT_CATEGORIES[c].module}>{AUDIT_CATEGORIES[c].label}</Tag> : <Tag>Other</Tag>;
}

function When({ at }: { at: string }) {
  const t = formatBsDateTime(at);
  return <span className="whitespace-nowrap">{t.date}<span className="body3 block text-ink-3">{t.time}</span></span>;
}

function Detail({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const t = row ? formatBsDateTime(row.at) : null;
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()} title={row ? `${actionLabel(row.action)} · ${entityLabel(row.entity)}` : ""} wide>
      {row && t && (
        <div className="flex flex-col gap-8">
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {[
              ["When", `${t.date} at ${t.time}`],
              ["Who", row.actor ? `${row.actor}${row.actorRole ? ` (${row.actorRole})` : ""}` : "System"],
              ["Record", row.target ?? entityLabel(row.entity)],
              ["Area", entityCategory(row.entity) ? AUDIT_CATEGORIES[entityCategory(row.entity)!].label : "Other"],
              ["Record id", row.entityId || "None"],
              ["Source", row.via ?? "Recorded by the module"],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-2">
                <dt className="label2 text-ink-3">{k}</dt>
                <dd className="body2 break-all text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-4">
            <h3 className="title3">{row.created ? "Details submitted" : "What changed"}</h3>
            {row.changes.length === 0 ? (
              <p className="body2 text-ink-3">No field changes were recorded for this entry.</p>
            ) : (
              <div className="cp-table-wrap">
                <div className="cp-table-scroll">
                  <table className="cp-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        {!row.created && <th>Before</th>}
                        <th>{row.created ? "Value" : "After"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {row.changes.map((c) => (
                        <tr key={c.key}>
                          <td className="label2 text-ink-2">{field(c.key)}</td>
                          {!row.created && <td className="max-w-72 whitespace-normal break-words text-ink-3">{c.from || "Empty"}</td>}
                          <td className="max-w-96 whitespace-normal break-words text-ink">{c.to || "Empty"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

const EMPTY: Omit<AuditFilters, "sort" | "dir"> = { category: "", entity: "", actor: "", action: "", from: "", to: "", q: "" };

export function AuditClient({ filters, page, pageSize, total, rows, options }: { filters: AuditFilters; page: number; pageSize: number; total: number; rows: Row[]; options: Options }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q);
  const [open, setOpen] = useState<Row | null>(null);
  const go = (next: Partial<AuditFilters> & { page?: number }) => {
    const merged = { ...filters, page: 1, ...next };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "sort" && v === "at") && !(k === "dir" && v === "desc") && !(k === "page" && v === 1)) params.set(k, String(v));
    router.push(`/app/audit?${params}`);
  };
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const filtered = Object.entries(EMPTY).some(([k]) => filters[k as keyof typeof EMPTY]);

  const perCategory = new Map<string, number>();
  let all = 0;
  for (const { entity, n } of options.counts) {
    const c = entityCategory(entity) ?? "other";
    perCategory.set(c, (perCategory.get(c) ?? 0) + n);
    all += n;
  }
  const categories = [...(Object.keys(AUDIT_CATEGORIES) as AuditCategory[]).filter((c) => perCategory.has(c)), ...(perCategory.has("other") ? ["other" as const] : [])];

  const sortBy = (key: AuditSort) => go({ sort: key, dir: filters.sort === key && filters.dir === "desc" ? "asc" : "desc" });
  const Th = ({ k, label }: { k: AuditSort; label: string }) => {
    const on = filters.sort === k;
    return (
      <th aria-sort={on ? (filters.dir === "asc" ? "ascending" : "descending") : undefined}>
        <button type="button" onClick={() => sortBy(k)}>{label}<Icon name={on ? (filters.dir === "asc" ? "chevron-up" : "chevron-down") : "sort"} size={14} /></button>
      </th>
    );
  };
  const entities = options.entities.filter((e) => !filters.category || (entityCategory(e) ?? "other") === filters.category);

  return (
    <div className="flex flex-col gap-8">
      <div className="cp-chips" role="group" aria-label="Area">
        <Chip selected={!filters.category} count={all} onClick={() => go({ category: "", entity: "" })}>Everything</Chip>
        {categories.map((c) => (
          <Chip key={c} selected={filters.category === c} count={perCategory.get(c)} onClick={() => go({ category: filters.category === c ? "" : c, entity: "" })}>
            {c === "other" ? "Other" : AUDIT_CATEGORIES[c].label}
          </Chip>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <form
          className="sm:col-span-2 xl:col-span-3"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim() });
          }}
        >
          <TextField label="Search" icon="search" placeholder="A person, student, receipt number, amount or record id. Press Enter." value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <Select label="Who" value={filters.actor} options={[{ value: "", label: "Anyone" }, ...options.actors]} onChange={(e) => go({ actor: e.target.value })} />
        <Select label="Did" value={filters.action} options={[{ value: "", label: "Any action" }, ...options.actions.map((a) => ({ value: a, label: actionLabel(a) }))]} onChange={(e) => go({ action: e.target.value })} />
        <Select label="What" value={filters.entity} options={[{ value: "", label: "Any record" }, ...entities.map((e) => ({ value: e, label: entityLabel(e) }))]} onChange={(e) => go({ entity: e.target.value })} />
        <BsDateField key={`from${filters.from}`} name="from" label="From" defaultValue={filters.from} onChange={(v) => go({ from: v })} />
        <BsDateField key={`to${filters.to}`} name="to" label="To" defaultValue={filters.to} onChange={(v) => go({ to: v })} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="body2 text-ink-2">{total.toLocaleString("en-IN")} {total === 1 ? "entry" : "entries"}{pages > 1 ? ` · page ${page} of ${pages}` : ""}</p>
        <div className="flex flex-wrap items-center gap-3">
          {filtered && <Button variant="ghost" onClick={() => { setQ(""); go({ ...EMPTY }); }}>Clear filters</Button>}
          <ExportButton action={() => exportAudit(filters)} filename="audit-log" />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="cp-card"><EmptyState module="academics" title="No entries" body={filtered ? "Nothing matches these filters. Widen the dates or clear a filter." : "Every change, approval, scan and booking made in Campus shows up here."} /></div>
      ) : (
        <div className="cp-table-wrap">
          <div className="cp-table-scroll">
            <table className="cp-table">
              <thead>
                <tr>
                  <Th k="at" label="When" />
                  <Th k="actor" label="Who" />
                  <Th k="action" label="Did" />
                  <Th k="entity" label="What" />
                  <th>Area</th>
                  <th><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} onClick={() => setOpen(r)} className="cursor-pointer">
                    <td><When at={r.at} /></td>
                    <td>
                      <span className="block max-w-56 truncate">{r.actor ?? "System"}</span>
                      {r.actorRole && <span className="body3 block text-ink-3">{r.actorRole}</span>}
                    </td>
                    <td><ActionBadge action={r.action} /></td>
                    <td>
                      <span className="block">{entityLabel(r.entity)}</span>
                      <span className="body3 block max-w-72 truncate text-ink-3" title={r.target ?? r.entityId}>{r.target ?? (r.entityId ? `#${r.entityId.slice(0, 8)}` : "")}</span>
                    </td>
                    <td><CategoryTag entity={r.entity} /></td>
                    <td className="text-right">
                      <button type="button" className="label2 inline-flex items-center gap-2 text-ink-2 hover:text-ink" onClick={(e) => { e.stopPropagation(); setOpen(r); }}>
                        {r.changes.length ? `${r.changes.length} ${r.changes.length === 1 ? "field" : "fields"}` : "View"}
                        <Icon name="chevron-right" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <Button variant="secondary" icon="chevron-left" disabled={page <= 1} onClick={() => go({ page: page - 1 })}>Previous</Button>
          <span className="body2 text-ink-2">Page {page} of {pages}</span>
          <Button variant="secondary" iconRight="chevron-right" disabled={page >= pages} onClick={() => go({ page: page + 1 })}>Next</Button>
        </div>
      )}

      <Detail row={open} onClose={() => setOpen(null)} />
    </div>
  );
}
