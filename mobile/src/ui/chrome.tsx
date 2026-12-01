import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { adToBs, BS_MONTHS } from "@campus/core/bs";
import { Art, useWiggle } from "./art";
import { Count } from "./count";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { LAYOUT } from "@campus/core/tokens";
import { EASE_OUT, figure, surface, themed, useColors, type ColorName } from "./theme";

export const TAB_BAR_HEIGHT = LAYOUT.tab;
export const TAB_BAR_LIFT = LAYOUT.tabLift;

export function useTabBarSpace() {
  return useSafeAreaInsets().bottom + TAB_BAR_HEIGHT + TAB_BAR_LIFT + LAYOUT.tabClear;
}

export function CircleButton({ icon, label, onPress, dot, color = "textPrimary" }: { icon: string; label: string; onPress: () => void; dot?: boolean; color?: ColorName }) {
  const s = useStyles();
  return (
    <Press onPress={onPress} accessibilityLabel={label} style={s.circle}>
      <Icon name={icon} size={22} color={color} />
      {dot ? <View style={s.dot} /> : null}
    </Press>
  );
}

export function PageTitle({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: LAYOUT.bar }}>
      <Text v="moment2" style={{ flex: 1 }} accessibilityRole="header">{title}</Text>
      {right ? <View style={{ flexDirection: "row", gap: 12 }}>{right}</View> : null}
    </View>
  );
}

export function TopBar({ leading, label, title, right }: { leading?: ReactNode; label?: string; title: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: LAYOUT.bar }}>
      {leading}
      <View style={{ flex: 1, gap: 4 }}>
        {label ? <Text v="body3" color="textTertiary" numberOfLines={1}>{label}</Text> : null}
        <Text v="title1" numberOfLines={1} accessibilityRole="header">{title}</Text>
      </View>
      {right ? <View style={{ flexDirection: "row", gap: 12 }}>{right}</View> : null}
    </View>
  );
}

export function Enter({ i = 0, children }: { i?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  return <Animated.View entering={reduced ? undefined : FadeInDown.delay(Math.min(i, 5) * 40).duration(320).easing(EASE_OUT)}>{children}</Animated.View>;
}

type FactItem = { label: string; value: ReactNode; onPress?: () => void; art?: string };

function Fact({ it, divided }: { it: FactItem; divided: boolean }) {
  const s = useStyles();
  const w = useWiggle();
  const plain = typeof it.value === "string" || typeof it.value === "number";
  const label = `${it.label}, ${plain ? it.value : ""}`;
  const inner = (
    <>
      {it.art ? <View style={{ marginBottom: 4 }}><Art name={it.art} size={36} wiggle={w.value} /></View> : null}
      <Text v="label3" color="textTertiary" center numberOfLines={1}>{it.label}</Text>
      {plain ? <Count v="headline3" center value={it.value as string | number} /> : it.value}
    </>
  );
  return it.onPress ? (
    <Press onPress={it.onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} accessibilityLabel={label} style={[s.fact, divided && s.divided]}>{inner}</Press>
  ) : (
    <View style={[s.fact, divided && s.divided]} accessible accessibilityLabel={label}>{inner}</View>
  );
}

export function FactRow({ items }: { items: FactItem[] }) {
  const s = useStyles();
  return <View style={s.facts}>{items.map((it, i) => <Fact key={it.label} it={it} divided={i > 0} />)}</View>;
}

export function Timeline({ time, title, subtitle, last, active }: { time: string; title: string; subtitle?: string | null; last?: boolean; active?: boolean }) {
  const s = useStyles();
  return (
    <View style={{ flexDirection: "row", gap: 12 }} accessible accessibilityLabel={[time, title, subtitle].filter(Boolean).join(", ")}>
      <View style={{ width: 64, paddingTop: 2 }}>
        <Text v="label2" color="textTertiary" num>{time}</Text>
      </View>
      <View style={{ width: 12, alignItems: "center" }}>
        <View style={[s.node, active && s.nodeOn]} />
        {!last && <View style={s.rail} />}
      </View>
      <View style={{ flex: 1, gap: 4, paddingBottom: last ? 0 : 20 }}>
        <Text v="label1">{title}</Text>
        {subtitle ? <Text v="body3" color="textSecondary">{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function DateStamp({ iso, tone = "neutral" }: { iso: string; tone?: "neutral" | "brand" | "error" }) {
  const s = useStyles();
  const c = useColors();
  const d = adToBs(iso.slice(0, 10));
  const [bg, fg] = tone === "error" ? (["errorTint", "errorText"] as const) : tone === "brand" ? (["brandTint", "brandText"] as const) : (["bgSecondary", "textSecondary"] as const);
  return (
    <View style={[s.stamp, { backgroundColor: c[bg] }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text v="headline3" color={tone === "neutral" ? "textPrimary" : fg} num style={figure}>{d.day}</Text>
      <Text v="label3" color={fg}>{BS_MONTHS[d.month - 1].slice(0, 3)}</Text>
    </View>
  );
}

const useStyles = themed((c) => ({
  stamp: { width: 60, minHeight: 64, borderRadius: 16, alignItems: "center", justifyContent: "center", gap: 0, paddingVertical: 8 },
  circle: { width: LAYOUT.bar, height: LAYOUT.bar, alignItems: "center", justifyContent: "center", ...surface(c, 22) },
  dot: { position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: c.error },
  facts: { flexDirection: "row" },
  fact: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 8 },
  divided: { borderLeftWidth: 1, borderLeftColor: c.borderSubtle },
  node: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: c.borderIntense },
  nodeOn: { backgroundColor: c.brand },
  rail: { flex: 1, width: 2, marginTop: 4, marginBottom: -1, backgroundColor: c.borderSubtle },
}));
