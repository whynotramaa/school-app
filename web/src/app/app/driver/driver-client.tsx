"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Banner, Button, EmptyState, SegmentedControl, Select } from "@/campus";
import { Confirm } from "@/components/kit/confirm";
import { useAction } from "@/components/kit/use-action";
import { endTrip, markStudent, recordPoint, sendSos, startTrip } from "./actions";

type Kind = "pickup" | "drop";
type Student = { id: string; name: string; stop: string; boarded: boolean; dropped: boolean };
type Props = {
  routes: { value: string; label: string }[];
  routeId: string | null;
  kind: Kind;
  trip: { id: string; state: "idle" | "active" | "done" } | null;
  students: Student[];
};

const SEND_EVERY_MS = 12_000;

function useLocationSharing(tripId: string | null) {
  const last = useRef<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState<"waiting" | "sharing" | "blocked" | "unsupported">("waiting");

  useEffect(() => {
    if (!tripId) return;
    if (!("geolocation" in navigator)) {
      setStatus("unsupported");
      return;
    }
    let latest: { lat: number; lng: number; speed: number | null } | null = null;
    async function send() {
      if (!latest) return;
      const result = await recordPoint({ tripId: tripId!, ...latest }).catch(() => null);
      if (result?.ok) setStatus("sharing");
    }
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        const first = !latest;
        latest = { lat: p.coords.latitude, lng: p.coords.longitude, speed: p.coords.speed };
        last.current = { lat: latest.lat, lng: latest.lng };
        if (first) send();
      },
      () => setStatus("blocked"),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    const timer = setInterval(send, SEND_EVERY_MS);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(timer);
    };
  }, [tripId]);

  return { status, last };
}

export function DriverClient({ routes, routeId, kind, trip, students }: Props) {
  const router = useRouter();
  const active = trip?.state === "active" ? trip.id : null;
  const { status, last } = useLocationSharing(active);
  const refresh = () => router.refresh();
  const start = useAction(startTrip, { success: "Trip started", onSuccess: refresh });
  const end = useAction(endTrip, { success: "Trip ended", onSuccess: refresh });
  const mark = useAction(markStudent, { onSuccess: refresh });
  const sos = useAction(sendSos, { success: (d) => `SOS sent to ${d.notified} people`, onSuccess: () => toast.info("Stay where you are. The office will call you.") });

  function choose(next: { route?: string; kind?: Kind }) {
    const params = new URLSearchParams({ route: next.route ?? routeId ?? "", kind: next.kind ?? kind });
    router.replace(`/app/driver?${params}`);
  }

  if (!routes.length) {
    return (
      <div className="cp-card">
        <EmptyState module="transport" title="No routes yet" body="Ask the transport manager to create a route. It will appear here." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="cp-card flex flex-col gap-6">
        <Select label="Route" value={routeId ?? ""} onChange={(e) => choose({ route: e.target.value })} options={routes} disabled={!!active} />
        <SegmentedControl label="Trip" value={kind} onChange={(v) => choose({ kind: v as Kind })} options={[{ value: "pickup", label: "Pickup" }, { value: "drop", label: "Drop" }]} />
      </div>

      {!trip && routeId && (
        <Button size="lg" icon="route" className="h-24 w-full text-2xl" loading={start.pending} onClick={() => start.run({ routeId, kind })}>Start trip</Button>
      )}

      {trip?.state === "done" && <Banner tone="success" title="Trip finished">This trip already ran today.</Banner>}

      {active && (
        <>
          <Banner tone={status === "blocked" || status === "unsupported" ? "error" : "info"} title={status === "sharing" ? "Sharing location" : status === "waiting" ? "Finding your location" : "Location is off"}>
            {status === "blocked" ? "Allow location for this site in your browser, then reload." : status === "unsupported" ? "This browser can't share location." : "Keep this page open while the trip runs."}
          </Banner>
          <Confirm
            title="End this trip?"
            body="Location sharing stops and guardians stop seeing the bus."
            confirmLabel="End trip"
            onConfirm={() => end.run({ tripId: active })}
            trigger={(open) => <Button size="lg" variant="secondary" className="h-24 w-full text-2xl" loading={end.pending} onClick={open}>End trip</Button>}
          />
          <Confirm
            title="Send SOS?"
            body="The principal, owner and transport manager get an email with your last location."
            confirmLabel="Send SOS"
            danger
            onConfirm={() => sos.run({ tripId: active, lat: last.current?.lat, lng: last.current?.lng })}
            trigger={(open) => <Button size="lg" variant="danger" icon="alert" className="h-28 w-full text-3xl" loading={sos.pending} onClick={open}>SOS</Button>}
          />
        </>
      )}

      {active && (
        <section>
          <h2 className="title2 mb-5">Students</h2>
          {students.length === 0 ? (
            <div className="cp-card">
              <EmptyState module="transport" title="No students on this trip" body="Students appear once they have a stop on this route for this trip." />
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {students.map((s) => (
                <li key={s.id} className="cp-card flex flex-col gap-5">
                  <div>
                    <p className="title3">{s.name}</p>
                    <p className="body2 text-ink-2">{s.stop}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Button size="lg" className="h-16 text-lg" variant={s.boarded ? "secondary" : "primary"} disabled={s.boarded || mark.pending} onClick={() => mark.run({ tripId: active, studentId: s.id, kind: "boarded" })}>Boarded</Button>
                    <Button size="lg" className="h-16 text-lg" variant={s.dropped ? "secondary" : "primary"} disabled={s.dropped || mark.pending} onClick={() => mark.run({ tripId: active, studentId: s.id, kind: "dropped" })}>Dropped</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
