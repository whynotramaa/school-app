"use client";

import { useEffect, useState } from "react";
import { DataTable, EmptyState, StatusPill } from "@/campus";
import { OsmMap } from "@/components/kit/osm-map";
import { ageLabel, clockTime } from "@campus/core/transport";
import type { BoardRow } from "@/server/transport";

const STATUS = { "not-started": "Not started", "on-route": "On the way", arrived: "Done" } as const;

export function BoardClient({ initial }: { initial: BoardRow[] }) {
  const [rows, setRows] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 5000);
    const poll = setInterval(async () => {
      const response = await fetch("/api/transport/live", { cache: "no-store" }).catch(() => null);
      if (response?.ok) setRows(await response.json());
    }, 10_000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, []);

  if (!rows.length) {
    return (
      <div className="cp-card">
        <EmptyState module="transport" title="No routes yet" body="Add a route with stops and a bus. Its pickup and drop trips show up here every day." />
      </div>
    );
  }

  const live = rows.filter((r) => r.status === "on-route" && r.last);
  const focus = rows.find((r) => r.key === selected) ?? live[0] ?? rows[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="min-w-0">
        <DataTable
          rows={rows}
          rowKey="key"
          pageSize={25}
          onRowClick={(r: BoardRow) => setSelected(r.key)}
          columns={[
            { key: "route", label: "Route", render: (r: BoardRow) => <span><span className="label1 block">{r.route}</span><span className="body3 text-ink-2">{r.kind === "pickup" ? "Pickup" : "Drop"}{r.bus ? ` · Bus ${r.bus}` : ""}</span></span> },
            { key: "status", label: "Status", render: (r: BoardRow) => <StatusPill status={r.status}>{STATUS[r.status]}</StatusPill> },
            { key: "started", label: "Started", render: (r: BoardRow) => <span className="cp-num">{clockTime(r.startedAt) || "—"}</span> },
            { key: "last", label: "Last position", render: (r: BoardRow) => <span className="cp-num">{r.last ? ageLabel(r.last.at, now) : "—"}</span> },
            { key: "late", label: "Late", render: (r: BoardRow) => (r.startedAt ? <span className={`cp-num ${r.lateMinutes > 0 ? "text-error-text" : ""}`}>{r.lateMinutes > 0 ? `${r.lateMinutes} min` : "On time"}</span> : "—") },
          ]}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <OsmMap
          stops={focus.stops}
          buses={live.map((r) => ({ id: r.key, label: r.bus ?? "Bus", lat: r.last!.lat, lng: r.last!.lng }))}
          height={420}
        />
        <p className="body3 text-ink-2">
          {live.length ? `${live.length} ${live.length === 1 ? "bus is" : "buses are"} on the road. Positions refresh every 10 seconds.` : "No bus is on the road. Locations show only while a trip is running."} Stops shown for {focus.route}.
        </p>
      </div>
    </div>
  );
}
