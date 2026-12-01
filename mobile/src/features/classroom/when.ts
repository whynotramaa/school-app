import { formatBsDateTime } from "@campus/core/time";

export function when(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const t = formatBsDateTime(iso);
  return minutes < 60 * 20 ? t.time : `${t.date}, ${t.time}`;
}
