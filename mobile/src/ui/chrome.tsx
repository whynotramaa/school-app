import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { LAYOUT } from "@campus/core/tokens";
import { EASE_OUT, surface, themed, type ColorName } from "./theme";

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

export function FactRow({ items }: { items: { label: string; value: ReactNode; onPress?: () => void }[] }) {
  const s = useStyles();
  return (
    <View style={s.facts}>
      {items.map((it, i) => {
        const label = `${it.label}, ${typeof it.value === "string" || typeof it.value === "number" ? it.value : ""}`;
        const inner = (
          <>
            <Text v="label3" color="textTertiary" center numberOfLines={1}>{it.label}</Text>
            {typeof it.value === "string" || typeof it.value === "number" ? <Text v="headline3" center num>{String(it.value)}</Text> : it.value}
          </>
        );
        return it.onPress ? (
          <Press key={it.label} onPress={it.onPress} accessibilityLabel={label} style={[s.fact, i > 0 && s.divided]}>{inner}</Press>
        ) : (
          <View key={it.label} style={[s.fact, i > 0 && s.divided]} accessible accessibilityLabel={label}>{inner}</View>
        );
      })}
    </View>
  );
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

const useStyles = themed((c) => ({
  circle: { width: LAYOUT.bar, height: LAYOUT.bar, alignItems: "center", justifyContent: "center", ...surface(c, 22) },
  dot: { position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: c.error },
  facts: { flexDirection: "row" },
  fact: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 8 },
  divided: { borderLeftWidth: 1, borderLeftColor: c.borderSubtle },
  node: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: c.borderIntense },
  nodeOn: { backgroundColor: c.brand },
  rail: { flex: 1, width: 2, marginTop: 4, marginBottom: -1, backgroundColor: c.borderSubtle },
}));
