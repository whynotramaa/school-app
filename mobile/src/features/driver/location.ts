import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { useKeepAwake } from "expo-keep-awake";
import { rpc } from "~/lib/rpc";

const SEND_EVERY_MS = 12_000;

export function useLocationSharing(tripId: string | null) {
  useKeepAwake(tripId ? "trip" : undefined, { suppressDeactivateWarnings: true });
  const last = useRef<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState<"waiting" | "sharing" | "denied" | "off" | "error">("waiting");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!tripId) return;
    setStatus("waiting");
    let latest: { lat: number; lng: number; speed: number | null } | null = null;
    let watch: Location.LocationSubscription | null = null;
    let alive = true;
    const send = async () => {
      if (!latest) return;
      const ok = await rpc("driver.recordPoint", { tripId, ...latest }).then(() => true, () => false);
      if (ok && alive) setStatus("sharing");
    };
    (async () => {
      try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!alive) return;
      if (!granted) return setStatus("denied");
      if (!(await Location.hasServicesEnabledAsync())) return setStatus("off");
      const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 }, (p) => {
        const first = !latest;
        latest = { lat: p.coords.latitude, lng: p.coords.longitude, speed: p.coords.speed !== null && p.coords.speed >= 0 ? p.coords.speed : null };
        last.current = { lat: latest.lat, lng: latest.lng };
        if (first) void send();
      });
      if (alive) watch = sub;
      else sub.remove();
      } catch {
        if (alive) setStatus("error");
      }
    })();
    const timer = setInterval(send, SEND_EVERY_MS);
    return () => {
      alive = false;
      watch?.remove();
      clearInterval(timer);
    };
  }, [tripId, attempt]);

  return { status, last, retry: () => setAttempt((n) => n + 1) };
}
