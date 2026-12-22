import { useState } from "react";
import { View } from "react-native";
import { adToBs, BS_MONTHS, BS_YEAR_RANGE, bsToAd, daysInBsMonth, formatAd, formatBs, todayIso, weekday } from "@campus/core/bs";
import { IconButton } from "./button";
import { Field } from "./fields";
import { Icon } from "./icon";
import { Press } from "./press";
import { Sheet } from "./sheet";
import { Text } from "./text";
import { themed } from "./theme";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function DateField({ label, value, onChange, error, hint, required, placeholder = "Pick a date" }: { label?: string; value: string | null | undefined; onChange: (iso: string) => void; error?: string; hint?: string; required?: boolean; placeholder?: string }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <Press onPress={() => setOpen(true)} scaleTo={0.99} style={[s.box, !!error && s.invalid]} accessibilityLabel={`${label ?? "Date"}, ${value ? formatBs(value) : placeholder}`} accessibilityHint="Opens a Bikram Sambat calendar">
        <Icon name="calendar" size={18} color="textTertiary" />
        <View style={{ flex: 1 }}>
          <Text v="body1" color={value ? "textPrimary" : "textTertiary"}>{value ? formatBs(value) : placeholder}</Text>
          {value && <Text v="label3" color="textTertiary">{formatAd(value)} AD</Text>}
        </View>
      </Press>
      <CalendarSheet open={open} onClose={() => setOpen(false)} title={label ?? "Pick a date"} value={value ?? null} onPick={(iso) => { onChange(iso); setOpen(false); }} />
    </Field>
  );
}

type CalendarProps = { value: string | null; onPick: (iso: string) => void };

export function CalendarSheet({ open, onClose, title, ...props }: CalendarProps & { open: boolean; onClose: () => void; title: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Calendar {...props} />
    </Sheet>
  );
}

function Calendar({ value, onPick }: CalendarProps) {
  const s = useStyles();
  const start = adToBs(value ?? todayIso());
  const [cursor, setCursor] = useState({ year: start.year, month: start.month });
  const today = todayIso();
  const count = daysInBsMonth(cursor.year, cursor.month);
  const lead = weekday(bsToAd({ ...cursor, day: 1 }));
  const shift = (d: number) => {
    const index = cursor.year * 12 + cursor.month - 1 + d;
    const year = Math.floor(index / 12);
    if (year < BS_YEAR_RANGE[0] || year > BS_YEAR_RANGE[1]) return;
    setCursor({ year, month: (index % 12) + 1 });
  };
  return (
    <>
      <View style={s.head}>
        <IconButton icon="chevron-left" label="Previous month" onPress={() => shift(-1)} />
        <Text v="title2" accessibilityRole="header" accessibilityLiveRegion="polite">{BS_MONTHS[cursor.month - 1]} {cursor.year}</Text>
        <IconButton icon="chevron-right" label="Next month" onPress={() => shift(1)} />
      </View>
      <View style={s.grid}>
        {DAYS.map((d) => <Text key={d} v="label3" color="textTertiary" center style={s.cell}>{d}</Text>)}
        {Array.from({ length: lead }, (_, i) => <View key={`l${i}`} style={s.cell} />)}
        {Array.from({ length: count }, (_, i) => {
          const iso = bsToAd({ ...cursor, day: i + 1 });
          const on = iso === value;
          return (
            <Press key={iso} onPress={() => { onPick(iso); }} style={[s.cell, s.day, on && s.dayOn, iso === today && !on && s.dayToday]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={formatBs(iso)}>
              <Text v="label1" color={on ? "onInk" : "textPrimary"} num>{i + 1}</Text>
            </Press>
          );
        })}
      </View>
      <Press onPress={() => onPick(today)} style={s.today} accessibilityRole="button">
        <Text v="label1" color="brandText">Today, {formatBs(today)}</Text>
      </Press>
    </>
  );
}

export function TimeField({ label, value, onChange, error }: { label?: string; value: string; onChange: (v: string) => void; error?: string }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const [h, m] = (value || "09:00").split(":").map(Number);
  const set = (hh: number, mm: number) => onChange(`${String((hh + 24) % 24).padStart(2, "0")}:${String((mm + 60) % 60).padStart(2, "0")}`);
  return (
    <Field label={label} error={error}>
      <Press onPress={() => setOpen(true)} scaleTo={0.99} style={[s.box, !!error && s.invalid]} accessibilityLabel={`${label ?? "Time"}, ${value || "not set"}`}>
        <Icon name="clock" size={18} color="textTertiary" />
        <Text v="body1" color={value ? "textPrimary" : "textTertiary"} num>{value || "Pick a time"}</Text>
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title={label ?? "Time"}>
        <View style={s.time}>
          <Spin label="Hour" value={h} onStep={(d) => set(h + d, m)} />
          <Text v="headline1">:</Text>
          <Spin label="Minute" value={m} onStep={(d) => set(h, m + d * 5)} />
        </View>
      </Sheet>
    </Field>
  );
}

function Spin({ label, value, onStep }: { label: string; value: number; onStep: (d: number) => void }) {
  return (
    <View style={{ alignItems: "center", gap: 8 }} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: String(value) }} accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => onStep(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
      <IconButton icon="chevron-up" label={`${label} up`} onPress={() => { onStep(1); }} tone="filled" />
      <Text v="headline1" num>{String(value).padStart(2, "0")}</Text>
      <IconButton icon="chevron-down" label={`${label} down`} onPress={() => { onStep(-1); }} tone="filled" />
    </View>
  );
}

const useStyles = themed((c) => ({
  box: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: c.borderModerate, backgroundColor: c.bg },
  invalid: { borderColor: c.error },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  day: { borderRadius: 999 },
  dayOn: { backgroundColor: c.inkFill },
  dayToday: { borderWidth: 1.5, borderColor: c.brand },
  today: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 16 },
  time: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, paddingVertical: 8 },
}));
