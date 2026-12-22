import { useState } from "react";
import { View } from "react-native";
import { minutesOf, shortTime, useMinute } from "~/features/day/clock";
import { Card, HueBar, hueOf, Icon, Press, subjectHue, Text, themed, useHues } from "~/ui";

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

function Hours({ start, end }: { start: string; end: string }) {
  const s = useStyles();
  return (
    <View style={s.hours}>
      <Text v="label1" num>{shortTime(start)}</Text>
      <Text v="label3" color="textTertiary" num>{shortTime(end)}</Text>
    </View>
  );
}

export function DayPeriods<S extends Slot>({ periods, slots, day, today, by, onSlot, onEmpty }: { periods: Period[]; slots: S[]; day: number; today: number; by: "section" | "teacher"; onSlot?: (s: S, p: Period) => void; onEmpty?: (p: Period) => void }) {
  const s = useStyles();
  const minute = useMinute();
  const hues = useHues();
  return (
    <Card padded={false} style={{ overflow: "hidden" }}>
      {periods.map((p, i) => {
        const now = day === today && minute >= minutesOf(p.startsAt) && minute < minutesOf(p.endsAt);
        const ruled = i > 0 && s.ruled;
        if (p.isBreak) {
          return (
            <View key={p.id} style={[s.pause, ruled]} accessible accessibilityLabel={`${p.name}, ${shortTime(p.startsAt)} to ${shortTime(p.endsAt)}`}>
              <Text v="label2" color="textTertiary" num style={s.hours}>{shortTime(p.startsAt)}</Text>
              <Text v="label2" color="textSecondary">{p.name}</Text>
            </View>
          );
        }
        const entries = slots.filter((x) => x.weekday === day && x.periodId === p.id);
        if (!entries.length) {
          return (
            <Press key={p.id} onPress={onEmpty && (() => onEmpty(p))} disabled={!onEmpty} dim={false} scaleTo={0.985} accessibilityLabel={`${p.name}, free${onEmpty ? ". Add a class" : ""}`} style={[s.row, ruled]}>
              <Hours start={p.startsAt} end={p.endsAt} />
              <Text v="label1" color="textTertiary" style={{ flex: 1 }}>Free</Text>
              {onEmpty ? <Icon name="plus" size={20} color="textTertiary" /> : null}
            </Press>
          );
        }
        return entries.map((sl, n) => {
          const detail = [by === "teacher" ? `${sl.grade} ${sl.section}` : (sl.teacher ?? "No teacher"), sl.room, sl.electiveGroup].filter(Boolean).join(" · ");
          const label = [now ? "Now" : null, sl.subject, p.name, `${shortTime(p.startsAt)} to ${shortTime(p.endsAt)}`, detail].filter(Boolean).join(", ");
          const hue = by === "teacher" ? hueOf(`${sl.grade} ${sl.section}`) : subjectHue(sl.subject);
          const style = [s.row, (i > 0 || n > 0) && s.ruled, now && { backgroundColor: hues[hue].tint }];
          const body = (
            <>
              <Hours start={p.startsAt} end={p.endsAt} />
              <HueBar hue={hue} height={36} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text v="title3" numberOfLines={1}>{sl.subject}</Text>
                <Text v="body3" color="textSecondary" numberOfLines={1}>{detail}</Text>
              </View>
              {onSlot ? <Icon name="chevron-right" size={18} color="textTertiary" /> : null}
            </>
          );
          return onSlot ? (
            <Press key={sl.id} onPress={() => onSlot(sl, p)} scaleTo={0.985} accessibilityLabel={label} style={style}>{body}</Press>
          ) : (
            <View key={sl.id} accessible accessibilityLabel={label} style={style}>{body}</View>
          );
        });
      })}
    </Card>
  );
}

const useStyles = themed((c) => ({
  strip: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 999, backgroundColor: c.bgSecondary },
  day: { flex: 1, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: c.inkFill },
  hours: { width: 52 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12, paddingHorizontal: 20 },
  pause: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 40, paddingHorizontal: 20, backgroundColor: c.bgSecondary },
  ruled: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
}));
