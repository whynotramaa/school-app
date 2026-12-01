import type { ReactElement } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

const ORDER = ["index", "menu", "notices", "space"];

export function TabSwipe({ route, navigation, children }: { route: { name: string }; navigation: { navigate: (name: string) => void }; children: ReactElement }) {
  const pan = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-24, 24])
    .failOffsetY([-12, 12])
    .onEnd((e) => {
      if (Math.abs(e.translationX) < 60 && Math.abs(e.velocityX) < 600) return;
      const next = ORDER[ORDER.indexOf(route.name) + (e.translationX < 0 ? 1 : -1)];
      if (next) navigation.navigate(next);
    });
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ flex: 1 }}>
        {children}
      </View>
    </GestureDetector>
  );
}
