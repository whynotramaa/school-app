import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { addDays, formatBs, todayIso } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import type { ChatMessage } from "./chat-parts";

export type Pending = ChatMessage & { realId?: string; known: Set<string> };
export type MessageItem = { key: string; m: ChatMessage; first: boolean; last: boolean; time: string | null; sending: boolean; animate: boolean };
export type Item = { key: string; day: string } | MessageItem;

const NEPAL = 5.75 * 3_600_000;
const GROUP_MS = 180_000;

function dayLabel(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  return formatBs(date, "short");
}

function merge(real: ChatMessage[], pending: Pending[]) {
  if (!pending.length) return { all: real, sent: new Set<string>() };
  const claimed = new Map<string, Pending>();
  for (const p of pending) {
    const match = real.find((m) => !claimed.has(m.id) && (p.realId ? m.id === p.realId : m.mine && m.body === p.body && !p.known.has(m.id)));
    if (match) claimed.set(match.id, p);
  }
  const sent = new Set([...claimed.values()].map((p) => p.id));
  const all: ChatMessage[] = real.map((m) => {
    const p = claimed.get(m.id);
    return p ? { ...m, id: p.id, local: p.local } : m;
  });
  return { all: [...all, ...pending.filter((p) => !sent.has(p.id))], sent };
}

export function buildTimeline(real: ChatMessage[], pending: Pending[], seen: Set<string> | null): Item[] {
  const { all, sent } = merge(real, pending);
  const today = todayIso();
  const stamps = all.map((m) => {
    const ms = Date.parse(m.at);
    const local = new Date(ms + NEPAL).toISOString();
    return { ms, day: local.slice(0, 10), time: local.slice(11, 16) };
  });
  const joins = (a: number, b: number) => {
    const x = all[a];
    const y = all[b];
    return !!x && !!y && x.authorId === y.authorId && !x.poll && !y.poll && stamps[a].day === stamps[b].day && Math.abs(stamps[b].ms - stamps[a].ms) < GROUP_MS;
  };
  const out: Item[] = [];
  all.forEach((m, i) => {
    const { day, time } = stamps[i];
    if (stamps[i - 1]?.day !== day) out.push({ key: `day-${day}`, day: dayLabel(day, today) });
    const last = !joins(i, i + 1);
    const sending = !!m.local && !sent.has(m.id);
    out.push({ key: m.id, m, first: !joins(i - 1, i), last, time: last ? formatTime(time) : null, sending, animate: sending || (!m.mine && !!seen && !seen.has(m.id)) });
  });
  return out.reverse();
}

export function useTimeline(messages: ChatMessage[] | undefined, pending: Pending[], atEnd: RefObject<boolean>) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState(0);
  const items = useMemo(() => buildTimeline(messages ?? [], pending, seen.current), [messages, pending]);
  useEffect(() => {
    if (!messages) return;
    const before = seen.current;
    seen.current = new Set(messages.map((m) => m.id));
    const arrived = before && !atEnd.current ? messages.filter((m) => !m.mine && !before.has(m.id)).length : 0;
    if (arrived) setFresh((n) => n + arrived);
  }, [messages, atEnd]);
  return { items, fresh, setFresh };
}
