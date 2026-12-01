"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, IconButton, Icon, TextField } from "@/campus";
import { Section } from "@/components/kit/page";
import { OsmMap } from "@/components/kit/osm-map";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { formatPaisa } from "@campus/core/money";
import { formatTime } from "@campus/core/time";
import { moveStop, removeStop, saveStop } from "../../actions";
import { RouteDialog, type RouteValues } from "../route-dialog";

type Stop = { id: string; name: string; lat: number; lng: number; pickupAt: string | null; dropAt: string | null };

export function RouteDetail({ route, buses, stops }: { route: RouteValues; buses: { value: string; label: string }[]; stops: Stop[] }) {
  const router = useRouter();
  const [editingRoute, setEditingRoute] = useState(false);
  const [editing, setEditing] = useState<Stop | null>(null);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [nonce, setNonce] = useState(0);
  const busLabel = buses.find((b) => b.value === route.busId)?.label;

  function reset() {
    setEditing(null);
    setLat("");
    setLng("");
    setNonce((n) => n + 1);
  }

  function edit(stop: Stop) {
    setEditing(stop);
    setLat(String(stop.lat));
    setLng(String(stop.lng));
    setNonce((n) => n + 1);
  }

  const form = useAction(saveStop, { success: "Stop saved", onSuccess: reset });
  const move = useAction(moveStop);
  const draft = lat !== "" && lng !== "" && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng)) ? { lat: Number(lat), lng: Number(lng) } : null;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Link href="/app/transport/routes" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
            <Icon name="chevron-left" size={16} />
            Routes
          </Link>
          <h2 className="title1">{route.name}</h2>
          <p className="body2 mt-2 text-ink-2">{busLabel ? `Bus ${busLabel}` : "No bus yet"} · {formatPaisa(route.monthlyFee)} a month</p>
        </div>
        <Button variant="secondary" icon="edit" onClick={() => setEditingRoute(true)}>Edit route</Button>
      </div>

      <Section title="Stops" description="Click the map to fill the coordinates of the stop you are adding.">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <OsmMap stops={stops} draft={draft} onPick={(a, b) => { setLat(String(a)); setLng(String(b)); }} height={380} />
            {stops.length === 0 ? (
              <div className="cp-card">
                <EmptyState module="transport" title="No stops yet" body="Add the first stop with the form. Stops run in the order listed." />
              </div>
            ) : (
              <ul className="cp-card divide-y divide-line !p-0">
                {stops.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-4 px-5 py-4">
                    <span className="label2 cp-num grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[var(--on-brand)]">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="label1 truncate">{s.name}</p>
                      <p className="body3 cp-num text-ink-2">
                        {s.pickupAt ? `Pickup ${formatTime(s.pickupAt)}` : "No pickup time"} · {s.dropAt ? `Drop ${formatTime(s.dropAt)}` : "No drop time"}
                      </p>
                    </div>
                    <IconButton icon="chevron-up" label={`Move ${s.name} up`} size="sm" disabled={i === 0 || move.pending} onClick={() => move.run({ id: s.id, direction: "up" })} />
                    <IconButton icon="chevron-down" label={`Move ${s.name} down`} size="sm" disabled={i === stops.length - 1 || move.pending} onClick={() => move.run({ id: s.id, direction: "down" })} />
                    <RowMenu label={s.name} onEdit={() => edit(s)} remove={{ action: removeStop, id: s.id, what: "Stop" }} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form key={nonce} onSubmit={form.onSubmit} className="cp-card flex h-fit flex-col gap-6">
            <h3 className="title3">{editing ? "Edit stop" : "Add stop"}</h3>
            <input type="hidden" name="routeId" value={route.id} />
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <TextField name="name" label="Stop name" placeholder="Baneshwor Chowk" defaultValue={editing?.name} error={form.errors.name} required />
            <div className="grid grid-cols-2 gap-5">
              <TextField name="lat" label="Latitude" placeholder="27.6915" value={lat} onChange={(e) => setLat(e.target.value)} error={form.errors.lat} required />
              <TextField name="lng" label="Longitude" placeholder="85.3420" value={lng} onChange={(e) => setLng(e.target.value)} error={form.errors.lng} required />
            </div>
            <div className="grid grid-cols-2 gap-5">
              <TextField name="pickupAt" type="time" label="Pickup time" defaultValue={editing?.pickupAt ?? ""} error={form.errors.pickupAt} />
              <TextField name="dropAt" type="time" label="Drop time" defaultValue={editing?.dropAt ?? ""} error={form.errors.dropAt} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" icon={editing ? "check-circle" : "plus"} loading={form.pending}>{editing ? "Save stop" : "Add stop"}</Button>
              {editing && <Button type="button" variant="secondary" onClick={reset}>Cancel</Button>}
            </div>
          </form>
        </div>
      </Section>

      <RouteDialog editing={editingRoute ? route : null} onClose={() => setEditingRoute(false)} buses={buses} onSaved={() => router.refresh()} />
    </div>
  );
}
