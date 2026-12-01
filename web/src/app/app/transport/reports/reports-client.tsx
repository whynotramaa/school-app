"use client";

import { useRouter } from "next/navigation";
import { Chip, DataTable, EmptyState, Select, StatTile, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { BsDateField } from "@/components/kit/fields";
import { formatBs } from "@campus/core/bs";
import { exportTrips } from "../actions";

type Row = { id: string; on: string; kind: "pickup" | "drop"; route: string; started: string; ended: string; duration: number | null; late: number };
type Filter = { from: string; to: string; routeId: string; lateOnly: boolean };

export function ReportsClient({ filter, routes, rows }: { filter: Filter; routes: { value: string; label: string }[]; rows: Row[] }) {
  const router = useRouter();
  function go(next: Partial<Filter>) {
    const f = { ...filter, ...next };
    const params = new URLSearchParams({ from: f.from, to: f.to });
    if (f.routeId) params.set("route", f.routeId);
    if (f.lateOnly) params.set("late", "1");
    router.push(`/app/transport/reports?${params}`);
  }
  const lateCount = rows.filter((r) => r.late > 0).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
        <StatTile label="Trips" value={rows.length} module="transport" />
        <StatTile label="Late trips" value={lateCount} module="transport" />
        <StatTile label="Total late minutes" value={rows.reduce((sum, r) => sum + r.late, 0)} unit="min" module="transport" />
      </div>
      <div className="flex flex-wrap items-end gap-5">
        <BsDateField key={`from${filter.from}`} name="from" label="From" defaultValue={filter.from} required onChange={(from) => go({ from })} />
        <BsDateField key={`to${filter.to}`} name="to" label="To" defaultValue={filter.to} required onChange={(to) => go({ to })} />
        <Select aria-label="Route" placeholder="All routes" value={filter.routeId} onChange={(e) => go({ routeId: e.target.value })} options={routes} />
        <Chip selected={filter.lateOnly} onClick={() => go({ lateOnly: !filter.lateOnly })}>Late trips only</Chip>
        <div className="ml-auto">
          <ExportButton action={() => exportTrips({ from: filter.from, to: filter.to, routeId: filter.routeId || null, lateOnly: filter.lateOnly })} filename="trips" />
        </div>
      </div>
      <DataTable
        rows={rows}
        pageSize={25}
        empty={<EmptyState module="transport" title="No trips in this range" body="Trips appear here once a driver starts one. Widen the dates to see more." />}
        columns={[
          { key: "on", label: "Date", sortable: true, render: (r: Row) => <span><span className="block">{formatBs(r.on, "short")}</span><span className="body3 text-ink-2">{r.on}</span></span> },
          { key: "route", label: "Route", sortable: true, render: (r: Row) => <span className="label1">{r.route}</span> },
          { key: "kind", label: "Trip", render: (r: Row) => (r.kind === "pickup" ? "Pickup" : "Drop") },
          { key: "started", label: "Started", render: (r: Row) => <span className="cp-num">{r.started || "Not started"}</span> },
          { key: "ended", label: "Ended", render: (r: Row) => <span className="cp-num">{r.ended || "—"}</span> },
          { key: "duration", label: "Duration", render: (r: Row) => <span className="cp-num">{r.duration == null ? "—" : `${r.duration} min`}</span> },
          { key: "late", label: "Late", sortable: true, render: (r: Row) => (r.late > 0 ? <StatusPill status="delayed">{r.late} min late</StatusPill> : <StatusPill status="arrived">On time</StatusPill>) },
        ]}
      />
    </div>
  );
}
