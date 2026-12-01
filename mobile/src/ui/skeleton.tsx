import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { themed } from "./theme";

export function Skeleton({ height = 16, width = "100%", radius = 8 }: { height?: number; width?: number | `${number}%`; radius?: number }) {
  const s = useStyles();
  const pulse = useSharedValue(0.55);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) pulse.set(withRepeat(withTiming(1, { duration: 900 }), -1, true));
  }, [pulse, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return (
    <Animated.View style={[{ height, width }, style]}>
      <View style={[s.block, { flex: 1, borderRadius: radius }]} />
    </Animated.View>
  );
}

export function SkeletonList({ rows = 5 }: { rows?: number }) {
  const s = useStyles();
  return (
    <View style={s.list} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Skeleton height={120} radius={20} />
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={s.row}>
          <Skeleton height={40} width={40} radius={12} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton height={14} width="60%" />
            <Skeleton height={12} width="40%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed((c) => ({
  block: { backgroundColor: c.bgSecondary },
  list: { gap: 20 },
  row: { flexDirection: "row", gap: 16, alignItems: "center" },
}));
