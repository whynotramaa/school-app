import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { adToBs, BS_MONTHS } from "@campus/core/bs";
import { Count } from "./count";
import { useHues, type HueName } from "./hue";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { LAYOUT } from "@campus/core/tokens";
import { EASE_OUT, surface, themed, type ColorName } from "./theme";

export const TAB_BAR_HEIGHT = LAYOUT.tab;

export function useTabBarSpace() {
  return useSafeAreaInsets().bottom + TAB_BAR_HEIGHT + LAYOUT.tabClear;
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

export function PageTitle({ title, label, right }: { title: ReactNode; label?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: LAYOUT.bar }}>
      <View style={{ flex: 1 }}>
        <Text v="moment2" accessibilityRole="header" numberOfLines={1}>{title}</Text>
        {label ? <Text v="body2" color="textSecondary" numberOfLines={1}>{label}</Text> : null}
      </View>
      {right ? <View style={{ flexDirection: "row", gap: 8 }}>{right}</View> : null}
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

type FactItem = { label: string; value: ReactNode; onPress?: () => void };

export function FactRow({ items }: { items: FactItem[] }) {
  const s = useStyles();
  return (
    <View style={s.facts}>
      {items.map((it, i) => {
        const plain = typeof it.value === "string" || typeof it.value === "number";
        const label = plain ? `${it.label}, ${it.value}` : it.label;
        const style = [s.fact, i > 0 && s.divided];
        const inner = (
          <>
            {plain ? <Count v="title1" value={it.value as string | number} /> : it.value}
            <Text v="label3" color="textSecondary" numberOfLines={2}>{it.label}</Text>
          </>
        );
        return it.onPress ? (
          <Press key={it.label} onPress={it.onPress} accessibilityLabel={label} style={style}>{inner}</Press>
        ) : (
          <View key={it.label} style={style} accessible accessibilityLabel={label}>{inner}</View>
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

export function DateStamp({ iso, hue }: { iso: string; hue: HueName }) {
  const s = useStyles();
  const { tint, ink } = useHues()[hue];
  const d = adToBs(iso.slice(0, 10));
  return (
    <View style={[s.stamp, { backgroundColor: tint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text v="title2" num style={{ color: ink }}>{d.day}</Text>
      <Text v="label3" numberOfLines={1} style={{ color: ink }}>{BS_MONTHS[d.month - 1]}</Text>
    </View>
  );
}

const useStyles = themed((c) => ({
  stamp: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  circle: { width: LAYOUT.bar, height: LAYOUT.bar, alignItems: "center", justifyContent: "center", ...surface(c, 22) },
  dot: { position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: c.error },
  facts: { flexDirection: "row" },
  fact: { flex: 1, gap: 2, paddingRight: 8 },
  divided: { borderLeftWidth: 1, borderLeftColor: c.borderSubtle, paddingLeft: 16 },
  node: { width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: c.borderIntense },
  nodeOn: { backgroundColor: c.brand },
  rail: { flex: 1, width: 2, marginTop: 4, marginBottom: -1, backgroundColor: c.borderSubtle },
}));
