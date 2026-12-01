import { useState } from "react";
import { View } from "react-native";
import { formatTime } from "@campus/core/time";
import { Art, Halftone, Icon, Press, subjectArt, surface, Text, themed, useColors, useWiggle } from "~/ui";

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

type Period = { id: string; name: string; startsAt: string; endsAt: string; isBreak: boolean };
type Slot = { id: string; weekday: number; periodId: string; subject: string; teacher: string | null; room: string | null; section: string; grade: string; electiveGroup: string | null };

export function useDay(today: number) {
  return useState(today > 5 ? 0 : today);
}

export function DayStrip({ day, today, onChange }: { day: number; today: number; onChange: (d: number) => void }) {
  const s = useStyles();
  return (
    <View style={s.strip} accessibilityRole="tablist">
      {DAYS.map((d, i) => {
        const on = i === day;
        return (
          <Press key={d} onPress={() => onChange(i)} style={[s.day, on && s.dayOn]} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${d}${i === today ? ", today" : ""}`}>
            <Text v="label2" color={on ? "onInk" : i === today ? "brandText" : "textSecondary"}>{d.slice(0, 3)}</Text>
          </Press>
        );
      })}
    </View>
  );
}

const clock = (t: string) => t.slice(0, 5);

export function periodState(day: number, start: string, end: string) {
  const now = new Date();
  const today = now.getDay();
  if (day !== today) return "later" as const;
  const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (hm >= clock(end)) return "past" as const;
  if (hm >= clock(start)) return "now" as const;
  return "later" as const;
}

export function PeriodCard({ start, end, name, subject, detail, state = "later", onPress }: { start: string; end: string; name: string; subject: string; detail?: string | null; state?: "past" | "now" | "later"; onPress?: () => void }) {
  const s = useStyles();
  const c = useColors();
  const w = useWiggle();
  const now = state === "now";
  const label = [now ? "Now" : state === "past" ? "Done" : null, subject, name, `${formatTime(start)} to ${formatTime(end)}`, detail].filter(Boolean).join(", ");
  const style = [s.card, now && s.cardNow, state === "past" && s.past];
  const body = (
    <>
      {now ? <Halftone color={c.brand} width={140} height={96} opacity={0.3} /> : null}
      <View style={s.time}>
        <Text v="label1" num>{formatTime(start)}</Text>
        <Text v="label3" color="textTertiary" num>{formatTime(end)}</Text>
      </View>
      <View style={s.rule} />
      <Art name={subjectArt(subject)} size={44} wiggle={w.value} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text v="label3" color={now ? "brandText" : "textTertiary"}>{now ? `Now · ${name}` : state === "past" ? `${name} · Done` : name}</Text>
        <Text v="title3" numberOfLines={1}>{subject}</Text>
        {detail ? <Text v="body3" color="textSecondary" numberOfLines={1}>{detail}</Text> : null}
      </View>
    </>
  );
  if (!onPress) return <View style={style} accessible accessibilityLabel={label}>{body}</View>;
  return (
    <Press onPress={onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} scaleTo={0.98} accessibilityLabel={label} style={style}>
      {body}
    </Press>
  );
}

function BreakLine({ name, start }: { name: string; start: string }) {
  const s = useStyles();
  return (
    <View style={s.breakRow} accessible accessibilityLabel={`${name} at ${formatTime(start)}`}>
      <View style={s.breakRule} />
      <Text v="label3" color="textTertiary">{name} · {formatTime(start)}</Text>
      <View style={s.breakRule} />
    </View>
  );
}

export function DayPeriods<S extends Slot>({ periods, slots, day, by, onSlot, onEmpty }: { periods: Period[]; slots: S[]; day: number; by: "section" | "teacher"; onSlot?: (s: S, p: Period) => void; onEmpty?: (p: Period) => void }) {
  const s = useStyles();
  return (
    <View style={{ gap: 12 }}>
      {periods.map((p) => {
        if (p.isBreak) return <BreakLine key={p.id} name={p.name} start={p.startsAt} />;
        const entries = slots.filter((x) => x.weekday === day && x.periodId === p.id);
        if (!entries.length) {
          return (
            <Press key={p.id} onPress={onEmpty && (() => onEmpty(p))} disabled={!onEmpty} dim={false} scaleTo={0.98} accessibilityLabel={`${p.name}, free${onEmpty ? ". Add a class" : ""}`} style={s.free}>
              <View style={s.time}>
                <Text v="label1" color="textTertiary" num>{formatTime(p.startsAt)}</Text>
                <Text v="label3" color="textTertiary" num>{formatTime(p.endsAt)}</Text>
              </View>
              <View style={s.rule} />
              <Text v="label1" color="textTertiary" style={{ flex: 1 }}>{p.name} · Free</Text>
              {onEmpty ? <Icon name="plus" size={20} color="textTertiary" /> : null}
            </Press>
          );
        }
        return entries.map((sl) => (
          <PeriodCard
            key={sl.id}
            start={p.startsAt}
            end={p.endsAt}
            name={p.name}
            subject={sl.subject}
            detail={[by === "teacher" ? `${sl.grade} ${sl.section}` : (sl.teacher ?? "No teacher"), sl.room, sl.electiveGroup].filter(Boolean).join(" · ")}
            state={periodState(day, p.startsAt, p.endsAt)}
            onPress={onSlot && (() => onSlot(sl, p))}
          />
        ));
      })}
    </View>
  );
}

const useStyles = themed((c) => ({
  strip: { flexDirection: "row", gap: 8, padding: 4, borderRadius: 16, backgroundColor: c.bgSecondary },
  day: { flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: c.textPrimary },
  card: { ...surface(c, 20), flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 84, overflow: "hidden" },
  cardNow: { borderColor: c.brand, borderWidth: 1.5 },
  past: { opacity: 0.75 },
  time: { width: 52, gap: 2 },
  rule: { width: 1, alignSelf: "stretch", backgroundColor: c.borderSubtle },
  free: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 64, borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.borderModerate },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  breakRule: { flex: 1, height: 1, backgroundColor: c.borderSubtle },
}));
