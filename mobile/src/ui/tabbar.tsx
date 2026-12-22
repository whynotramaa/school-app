import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import { TAB_BAR_HEIGHT } from "./chrome";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { themed } from "./theme";

export type TabMeta = Record<string, readonly [label: string, icon: string]>;

export function TabBar({ state, emitter, navigateToTab, meta }: BottomTabBarProps & { meta: TabMeta }) {
  const s = useStyles();
  const bottom = useSafeAreaInsets().bottom;
  return (
    <View style={[s.bar, { paddingBottom: bottom }]} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const [label, icon] = meta[route.name] ?? [route.name, "info"];
        const focused = state.index === i;
        const color = focused ? "textPrimary" : "textTertiary";
        return (
          <Press
            key={route.key}
            onPress={() => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            scaleTo={0.94}
            hitSlop={0}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={s.item}
          >
            <Icon name={icon} size={24} color={color} filled={focused} />
            <Text v="label3" color={color} numberOfLines={1} maxFontSizeMultiplier={1.2}>{label}</Text>
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = themed((c) => ({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", paddingHorizontal: 8, backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.borderModerate },
  item: { flex: 1, height: TAB_BAR_HEIGHT, alignItems: "center", justifyContent: "center", gap: 4 },
}));
