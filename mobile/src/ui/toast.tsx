import { useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "./icon";
import { Text } from "./text";
import { EASE_OUT, themed } from "./theme";

type Toast = { id: number; tone: "success" | "error" | "info"; message: string };

let items: Toast[] = [];
const listeners = new Set<() => void>();
let next = 1;

function push(tone: Toast["tone"], message: string) {
  const id = next++;
  items = [...items.slice(-2), { id, tone, message }];
  listeners.forEach((l) => l());
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    listeners.forEach((l) => l());
  }, tone === "error" ? 4500 : 2800);
}

export const toast = {
  success: (m: string) => push("success", m),
  error: (m: string) => push("error", m),
  info: (m: string) => push("info", m),
};

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const ICON = { success: "check-circle", error: "alert", info: "info" } as const;

export function ToastHost() {
  const list = useSyncExternalStore(subscribe, () => items);
  const insets = useSafeAreaInsets();
  const s = useStyles();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8 }]}>
      {list.map((t) => (
        <Animated.View key={t.id} entering={FadeInUp.duration(220).easing(EASE_OUT)} exiting={FadeOutUp.duration(160)} style={s.toast} accessibilityLiveRegion="polite" accessibilityRole="alert">
          <Icon name={ICON[t.tone]} size={18} color={t.tone === "error" ? "error" : t.tone === "success" ? "success" : "brand"} />
          <Text v="label1" color="onInk" style={s.text}>{t.message}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

const useStyles = themed((c) => ({
  toast: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginBottom: 8, paddingVertical: 16, paddingHorizontal: 16, borderRadius: 16, backgroundColor: c.inkFill, alignSelf: "center", maxWidth: 480, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  text: { flexShrink: 1 },
}));
