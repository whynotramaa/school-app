import { Children, type ReactNode } from "react";
import { View } from "react-native";
import { Count } from "./count";
import { Press } from "./press";
import { Text } from "./text";
import { surface, themed } from "./theme";

type StatProps = { label: string; value: string | number; hint?: string | null; onPress?: () => void; unit?: string; prefix?: string };

export function Stat({ label, value, hint, onPress, unit, prefix }: StatProps) {
  const s = useStyles();
  const body = (
    <>
      <Text v="label2" color="textSecondary">{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
        {prefix ? <Text v="label2" color="textTertiary">{prefix}</Text> : null}
        <Count v="headline3" value={value} numberOfLines={1} style={{ flexShrink: 1 }} />
        {unit ? <Text v="label2" color="textTertiary">{unit}</Text> : null}
      </View>
      {hint ? <Text v="body3" color="textTertiary">{hint}</Text> : null}
    </>
  );
  const name = [label, [prefix, value, unit].filter(Boolean).join(" "), hint].filter(Boolean).join(", ");
  return onPress ? (
    <Press onPress={onPress} scaleTo={0.98} accessibilityLabel={name} style={s.stat}>{body}</Press>
  ) : (
    <View accessible accessibilityLabel={name} style={s.stat}>{body}</View>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.grid}>
      {Children.toArray(children).map((child, i) => <View key={i} style={s.cell}>{child}</View>)}
    </View>
  );
}

const useStyles = themed((c) => ({
  grid: { ...surface(c), flexDirection: "row", flexWrap: "wrap", overflow: "hidden" },
  cell: { flexGrow: 1, flexBasis: "45%", borderTopWidth: 1, borderLeftWidth: 1, borderColor: c.borderSubtle, marginTop: -1, marginLeft: -1 },
  stat: { flexGrow: 1, padding: 20, gap: 4 },
}));
