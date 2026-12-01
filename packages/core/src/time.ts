import { formatBs } from "./bs";

export function formatTime(value: string | null | undefined) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function minutesBetween(start: string, end: string) {
  const toMin = (v: string) => {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  };
  return toMin(end) - toMin(start);
}

export function formatBsDateTime(at: string) {
  const local = new Date(new Date(at).getTime() + 5.75 * 3_600_000).toISOString();
  return { date: formatBs(local.slice(0, 10)), time: formatTime(local.slice(11, 16)) };
}
