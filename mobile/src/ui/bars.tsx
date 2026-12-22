import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useHues } from "./hue";
import { Text } from "./text";
import { EASE_OUT, useColors } from "./theme";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

const PLOT = 160;
const AXIS = 48;

export function Columns({ data, format, axis = format, max: fixed, ticks = 4, highlight, tone }: { data: { label: string; value: number }[]; format: (n: number) => string; axis?: (n: number) => string; max?: number; ticks?: number; highlight?: number; tone?: (d: { label: string; value: number }, i: number) => string | undefined }) {
  const c = useColors();
  const hues = useHues();
  const top = fixed ?? niceMax(Math.max(0, ...data.map((d) => d.value)));
  const steps = Array.from({ length: ticks + 1 }, (_, i) => (top / ticks) * (ticks - i));
  const on = highlight ?? data.length - 1;
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={data.map((d) => `${d.label} ${format(d.value)}`).join(", ")}>
      <View style={{ flexDirection: "row", height: PLOT, paddingTop: 8 }}>
        <View style={{ width: AXIS, justifyContent: "space-between", paddingRight: 8 }}>
          {steps.map((v, i) => (
            <Text key={i} v="label3" color="textTertiary" num numberOfLines={1} style={{ textAlign: "right", lineHeight: 16, marginTop: i === 0 ? -8 : 0, marginBottom: i === ticks ? -8 : 0 }}>{axis(v)}</Text>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "space-between" }}>
            {steps.map((_, i) => <View key={i} style={{ height: 1, backgroundColor: i === ticks ? c.borderModerate : c.borderSubtle }} />)}
          </View>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 12, paddingHorizontal: 8 }}>
            {data.map((d, i) => (
              <View key={i} style={{ flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end" }}>
                <View style={{ width: "100%", maxWidth: 32, height: `${Math.min(100, Math.max(2, (d.value / top) * 100))}%`, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: tone?.(d, i) ?? (i === on ? c.brand : hues.sky.tint) }} />
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", paddingLeft: AXIS + 8, paddingRight: 8, gap: 12 }}>
        {data.map((d, i) => (
          <Text key={i} v="label3" color={i === on ? "textPrimary" : "textTertiary"} numberOfLines={1} style={{ flex: 1, textAlign: "center" }}>{d.label}</Text>
        ))}
      </View>
    </View>
  );
}

export function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const c = useColors();
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <View style={{ gap: 16 }}>
      {rows.map((r) => (
        <View key={r.label} style={{ gap: 8 }} accessible accessibilityLabel={`${r.label}, ${r.n}`}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <Text v="label1" style={{ flex: 1 }} numberOfLines={1}>{r.label}</Text>
            <Text v="title3" num>{r.n}</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.bgSecondary, overflow: "hidden" }}>
            <View style={{ width: `${(r.n / max) * 100}%`, height: "100%", borderRadius: 3, backgroundColor: c.brand }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const TICK = 2;
const GAP = 3;

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const count = Math.max(1, Math.floor((width + GAP) / (TICK + GAP)));
  const step = count > 1 ? (width - TICK) / (count - 1) : width;
  const filled = max ? Math.round(Math.min(1, Math.max(0, value / max)) * count) : 0;
  const ticks = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `M${((from + i) * step + TICK / 2).toFixed(2)} 1V13`).join("");
  return (
    <View
      style={{ height: 14 }}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max, now: value }}
    >
      {width > 0 && (
        <Svg width={width} height={14}>
          <Path d={ticks(filled, count)} stroke={c.borderModerate} strokeWidth={TICK} strokeLinecap="round" />
          <Path d={ticks(0, filled)} stroke={c.brand} strokeWidth={TICK} strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}

export function ProgressBar({ value, max, label, caption }: { value: number; max: number; label: string; caption?: string }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const share = max ? Math.min(1, Math.max(0, value / max)) : 0;
  const pct = Math.round(share * 100);
  const ratio = share && Math.max(0.03, share);
  const done = max > 0 && value >= max;
  const fill = useSharedValue(reduced ? ratio : 0);
  useEffect(() => {
    fill.set(reduced ? ratio : withTiming(ratio, { duration: 600, easing: EASE_OUT }));
  }, [ratio, reduced, fill]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: `${(fill.get() - 1) * 100}%` }] }));
  return (
    <View style={{ gap: 8 }} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max, now: value }}>
      {caption ? (
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
          <Text v="label3" color="textTertiary" numberOfLines={1} style={{ flex: 1 }}>{caption}</Text>
          <Text v="label2" color={done ? "successText" : "textPrimary"} num>{pct}%</Text>
        </View>
      ) : null}
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.bgSecondary, overflow: "hidden" }}>
        <Animated.View style={[{ height: "100%", borderRadius: 4, backgroundColor: done ? c.success : c.brand }, bar]} />
      </View>
    </View>
  );
}
