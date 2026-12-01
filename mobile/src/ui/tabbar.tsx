import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import { TAB_BAR_HEIGHT, TAB_BAR_LIFT } from "./chrome";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { COLORS, LAYOUT } from "@campus/core/tokens";
import { EASE_OUT, themed, useColors } from "./theme";

const INSET = 6;

export type TabMeta = Record<string, readonly [label: string, icon: string]>;

function Item({ label, icon, focused, onPress, onLongPress }: { label: string; icon: string; focused: boolean; onPress: () => void; onLongPress: () => void }) {
  const c = useColors();
  const ink = c.textPrimary;
  const on = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(focused ? 1 : 0, { duration: 200, easing: EASE_OUT }));
  }, [focused, on]);
  const tint = useAnimatedStyle(() => ({ opacity: 0.55 + on.get() * 0.45 }));
  return (
    <Press onPress={onPress} onLongPress={onLongPress} scaleTo={0.94} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label} style={{ flex: 1, height: TAB_BAR_HEIGHT, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ alignItems: "center", gap: 4 }, tint]}>
        <Icon name={icon} size={22} tint={ink} />
        <Text v="label3" style={{ color: ink }}>{label}</Text>
      </Animated.View>
    </Press>
  );
}

export function FloatingTabBar({ state, emitter, navigateToTab, meta }: BottomTabBarProps & { meta: TabMeta }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [inner, setInner] = useState(0);
  const slot = inner / Math.max(1, state.routes.length);
  const x = useSharedValue(state.index * slot);
  const stretch = useSharedValue(0);
  useEffect(() => {
    const to = state.index * slot;
    if (reduced || !slot) {
      x.set(to);
      return;
    }
    x.set(withSpring(to, { damping: 22, stiffness: 260, mass: 0.9 }));
    stretch.set(withSequence(withTiming(1, { duration: 120, easing: EASE_OUT }), withTiming(0, { duration: 260, easing: EASE_OUT })));
  }, [state.index, slot, reduced, x, stretch]);
  const pill = useAnimatedStyle(() => ({ width: slot, transform: [{ translateX: x.get() }, { scaleX: 1 + stretch.get() * 0.12 }] }));
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: LAYOUT.gutter, right: LAYOUT.gutter, bottom: insets.bottom + TAB_BAR_LIFT }}>
      <View style={s.bar} accessibilityRole="tablist" onLayout={(e: LayoutChangeEvent) => setInner(e.nativeEvent.layout.width - INSET * 2)}>
        {slot > 0 && <Animated.View pointerEvents="none" style={[s.pill, pill]} />}
        {state.routes.map((route, i) => {
          const [label, icon] = meta[route.name] ?? [route.name, "info"];
          const focused = state.index === i;
          return (
            <Item
              key={route.key}
              label={label}
              icon={icon}
              focused={focused}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themed((c) => {
  const dark = c.bg !== COLORS.light.bg;
  return {
  pill: { position: "absolute", left: INSET, top: INSET - 1, height: TAB_BAR_HEIGHT - INSET * 2, borderRadius: TAB_BAR_HEIGHT / 2 - INSET, backgroundColor: dark ? c.pressTint : c.brandTint },
  bar: { flexDirection: "row", height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, paddingHorizontal: INSET, backgroundColor: c.bgRaised, borderWidth: 1, borderColor: c.borderSubtle, shadowColor: "#18181b", shadowOpacity: dark ? 0.4 : 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: dark ? 8 : 6 },
  };
});
