import { useState } from "react";
import { View } from "react-native";
import { formatTime } from "@campus/core/time";
import { Group, Press, Row, Text, themed, useColors } from "~/ui";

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

export function DayPeriods<S extends Slot>({ periods, slots, day, by, onSlot, onEmpty }: { periods: Period[]; slots: S[]; day: number; by: "section" | "teacher"; onSlot?: (s: S, p: Period) => void; onEmpty?: (p: Period) => void }) {
  const c = useColors();
  return (
    <Group>
      {periods.map((p, i) => {
        const last = i === periods.length - 1;
        const time = `${formatTime(p.startsAt)} to ${formatTime(p.endsAt)}`;
        if (p.isBreak) {
          return (
            <View key={p.id} style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.bgSecondary }}>
              <Text v="label3" color="textTertiary">{p.name.toUpperCase()} · {formatTime(p.startsAt)}</Text>
            </View>
          );
        }
        const entries = slots.filter((s) => s.weekday === day && s.periodId === p.id);
        if (!entries.length) return <Row key={p.id} title="Free" subtitle={`${p.name} · ${time}`} icon="plus" iconColor="textTertiary" onPress={onEmpty && (() => onEmpty(p))} chevron={false} last={last} />;
        return entries.map((sl, j) => (
          <Row
            key={sl.id}
            title={sl.subject}
            subtitle={[by === "teacher" ? `${sl.grade} ${sl.section}` : (sl.teacher ?? "No teacher"), sl.room, sl.electiveGroup].filter(Boolean).join(" · ")}
            meta={`${p.name} · ${time}`}
            icon="book"
            iconColor="moduleAcademics"
            onPress={onSlot && (() => onSlot(sl, p))}
            last={last && j === entries.length - 1}
          />
        ));
      })}
    </Group>
  );
}

const useStyles = themed((c) => ({
  strip: { flexDirection: "row", gap: 8, padding: 4, borderRadius: 16, backgroundColor: c.bgSecondary },
  day: { flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: c.textPrimary },
}));
