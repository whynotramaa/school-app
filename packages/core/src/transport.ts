const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const VEHICLES = ["bus", "van"] as const;
export type Vehicle = (typeof VEHICLES)[number];
export const VEHICLE_LABEL: Record<Vehicle, string> = { bus: "Bus", van: "Van" };
export const VEHICLE_PLURAL: Record<Vehicle, string> = { bus: "Buses", van: "Vans" };

export const FALLBACK_KMH = 20;
export const APPROACH_MINUTES = 5;

export function clockTime(value: string | Date | null | undefined) {
  return value ? clock.format(new Date(value)) : "";
}

export function minutesOfDay(date: Date) {
  const [h, m] = clock.format(date).split(":").map(Number);
  return h * 60 + m;
}

export function timeToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function etaMinutes(km: number, speedMps: number | null | undefined) {
  const kmh = speedMps && speedMps * 3.6 > 5 ? speedMps * 3.6 : FALLBACK_KMH;
  return (km / kmh) * 60;
}

export function ageLabel(iso: string, now: number) {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  return `${Math.round(seconds / 3600)} h ago`;
}

export function mapsLink(lat: number, lng: number) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}
