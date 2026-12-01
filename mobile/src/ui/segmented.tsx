import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from "react-native-reanimated";
import { Press } from "./press";
import { Text } from "./text";
import { EASE_IN_OUT, themed } from "./theme";

type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Option<T>[]; onChange: (v: T) => void; label?: string }) {
  const s = useStyles();
  const [width, setWidth] = useState(0);
  const reduced = useReducedMotion();
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const inset = 2;
  const segment = width / options.length;
  const thumb = useAnimatedStyle(() => {
    const x = index * segment + inset;
    return { width: segment - inset * 2, transform: [{ translateX: reduced ? x : withTiming(x, { duration: 200, easing: EASE_IN_OUT }) }] };
  });
  return (
    <View style={s.track} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist" accessibilityLabel={label}>
      {width > 0 && <Animated.View style={[s.thumb, thumb]} />}
      {options.map((o) => (
        <Press
          key={o.value}
          style={s.item}
          scaleTo={1}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          accessibilityLabel={o.label}
          onPress={() => {
            if (o.value === value) return;
            onChange(o.value);
          }}
        >
          <Text v="label2" color={o.value === value ? "textPrimary" : "textSecondary"} numberOfLines={1}>{o.label}</Text>
        </Press>
      ))}
    </View>
  );
}

const useStyles = themed((c) => ({
  track: { flexDirection: "row", backgroundColor: c.bgSecondary, borderRadius: 999, minHeight: 44 },
  thumb: { position: "absolute", top: 2, bottom: 2, left: 0, borderRadius: 999, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle },
  item: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
}));
