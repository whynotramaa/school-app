import type { ReactNode } from "react";
import { View } from "react-native";
import { Card } from "./card";
import { Press } from "./press";
import { Text } from "./text";
import { figure, themed, usePastel } from "./theme";

type StatProps = { tone?: number; label: string; value: string | number; hint?: string | null; onPress?: () => void; unit?: string; prefix?: string; inset?: boolean };

function Figure({ value, unit, prefix, inset }: { value: string | number; unit?: string; prefix?: string; inset?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
      {prefix ? <Text v="title2" color="textTertiary">{prefix}</Text> : null}
      <Text v={inset || prefix ? "headline3" : "headline2"} num numberOfLines={1} style={[{ flexShrink: 1 }, figure]}>{String(value)}</Text>
      {unit ? <Text v="title2" color="textTertiary">{unit}</Text> : null}
    </View>
  );
}

function Body({ label, value, hint, unit, prefix, inset }: StatProps) {
  return (
    <View style={{ gap: 4, flexGrow: 1 }}>
      <Text v="label2" color="textSecondary" numberOfLines={inset ? 2 : undefined} style={inset ? { minHeight: 36 } : undefined}>{label}</Text>
      <Figure value={value} unit={unit} prefix={prefix} inset={inset} />
      {hint ? <Text v="body3" color="textTertiary">{hint}</Text> : null}
    </View>
  );
}

export function Tile(props: StatProps) {
  const s = useStyles();
  const pastel = usePastel();
  const body = <View style={[s.tile, props.tone !== undefined && { backgroundColor: pastel(props.tone) }]}><Body {...props} inset /></View>;
  return props.onPress ? <Press onPress={props.onPress} style={s.cell} accessibilityLabel={`${props.label}, ${props.prefix ?? ""} ${props.value} ${props.unit ?? ""}`.replace(/\s+/g, " ").trim()}>{body}</Press> : <View style={s.cell}>{body}</View>;
}

export function Stat(props: StatProps) {
  if (props.inset) return <Tile {...props} />;
  const body = (
    <Card style={{ flexGrow: 1 }}>
      <Body {...props} />
    </Card>
  );
  if (!props.onPress) return <View style={{ flexGrow: 1, flexBasis: "45%", minWidth: 148 }}>{body}</View>;
  return props.onPress ? <Press onPress={props.onPress} style={{ flexGrow: 1, flexBasis: "45%", minWidth: 148 }} accessibilityLabel={`${props.label}, ${props.value}`}>{body}</Press> : body;
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{children}</View>;
}

const useStyles = themed((c) => ({
  cell: { flexGrow: 1, flexBasis: "45%", minWidth: 120 },
  tile: { flexGrow: 1, backgroundColor: c.bgSecondary, borderRadius: 16, padding: 16 },
}));
