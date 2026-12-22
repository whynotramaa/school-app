import { useRef } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { Card, Divider, FactRow, Group, haptic, Pill, Press, Row, Text, themed, useColors, useHues, type ColorName, type HueName } from "~/ui";

export const ORDER = ["present", "absent", "late", "leave"] as const;
export type Mark = (typeof ORDER)[number];
export const LABEL: Record<Mark, string> = { present: "Present", absent: "Absent", late: "Late", leave: "On leave" };
const SHORT: Record<Mark, string> = { present: "P", absent: "A", late: "L", leave: "Lv" };
export const DOT: Record<Mark, ColorName> = { present: "success", absent: "error", late: "warning", leave: "brand" };
const ON: Record<Mark, [ColorName, ColorName]> = { present: ["successTint", "successText"], absent: ["errorTint", "errorText"], late: ["warningTint", "warningText"], leave: ["brandTint", "brandText"] };
export const ROW_HUE: Record<Mark, HueName | null> = { present: null, absent: "peach", late: "butter", leave: "sky" };

export function MarkPicker({ value, onChange, name }: { value: Mark; onChange: (m: Mark) => void; name: string }) {
  const s = useStyles();
  const c = useColors();
  const hues = useHues();
  const last = useRef(0);
  if (value === "leave") {
    return (
      <View style={s.marks} accessibilityLabel={`${name} is on approved leave`}>
        <View style={[s.mark, { backgroundColor: hues.sky.solid }]}><Text v="label1" color="onBrand">On approved leave</Text></View>
      </View>
    );
  }
  const away = value === "absent" || value === "late";
  return (
    <View style={s.marks} accessibilityRole="radiogroup" accessibilityLabel={`Attendance for ${name}`}>
      <Press onPress={() => { haptic.select(); onChange("present"); }} style={[s.mark, { backgroundColor: away ? c.bg : hues.mint.tint }]} accessibilityRole="radio" accessibilityState={{ checked: value === "present" }} accessibilityLabel="Present" hitSlop={4}>
        <Text v="label1" color="textSecondary" style={value === "present" && { color: hues.mint.ink }}>Present</Text>
      </Press>
      <Press
        onPress={() => {
          const now = Date.now();
          const double = now - last.current < 350;
          last.current = double ? 0 : now;
          haptic.select();
          onChange(double ? (value === "late" ? "absent" : "late") : "absent");
        }}
        style={[s.mark, away && { backgroundColor: hues[value === "late" ? "butter" : "peach"].solid }]}
        accessibilityRole="radio"
        accessibilityState={{ checked: away }}
        accessibilityLabel={value === "late" ? "Late" : "Absent"}
        accessibilityHint="Double tap to mark late"
        hitSlop={4}
      >
        <Text v="label1" color={away ? "onBrand" : "textSecondary"}>{value === "late" ? "Late" : "Absent"}</Text>
      </Press>
    </View>
  );
}

export function Legend() {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
      {ORDER.map((k) => (
        <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c[DOT[k]] }} />
          <Text v="body3" color="textSecondary">{LABEL[k]}</Text>
        </View>
      ))}
    </View>
  );
}

type Report = { present: number; late: number; absent: number; leave: number; pct: number | null; records: { id: string; on: string; status: string; period: string | null; subject: string | null }[] };

export function MonthReport({ report }: { report: Report }) {
  return (
    <>
      <Card>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }} accessible accessibilityLabel={`Attendance ${report.pct === null ? "no data" : `${report.pct} percent`}`}>
          <Text v="headline2" num>{report.pct === null ? "-" : report.pct}</Text>
          {report.pct === null ? null : <Text v="title2" color="textTertiary">%</Text>}
          <Text v="label2" color="textSecondary" style={{ marginLeft: 8 }}>Attendance</Text>
        </View>
        <Divider />
        <FactRow items={[{ label: "Present", value: report.present }, { label: "Late", value: report.late }, { label: "Absent", value: report.absent }, { label: "Leave", value: report.leave }]} />
      </Card>
      <Group>
        {report.records.length === 0 ? (
          <Row title="Nothing was marked this month" icon="info" last />
        ) : (
          report.records.map((r, i) => <Row key={r.id} title={formatBs(r.on)} subtitle={r.period ? `${r.period}${r.subject ? ` · ${r.subject}` : ""}` : "Whole day"} trailing={<Pill status={r.status as Mark} />} last={i === report.records.length - 1} />)
        )}
      </Group>
    </>
  );
}

const useStyles = themed((c) => ({
  marks: { flexDirection: "row", gap: 8 },
  mark: { flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.bgSecondary },
}));
