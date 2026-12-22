import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { surface, themed } from "./theme";

function Block({ height, width = "100%", radius = 8 }: { height: number; width?: number | `${number}%`; radius?: number }) {
  const s = useStyles();
  return <View style={[s.block, { height, width, borderRadius: radius }]} />;
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  const s = useStyles();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!reduced) pulse.set(withRepeat(withTiming(0.5, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [pulse, reduced]);
  const breathe = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return (
    <Animated.View style={[s.list, breathe]} accessible accessibilityLabel="Loading" accessibilityRole="progressbar">
      <View style={[s.card, { padding: 20, gap: 12 }]}>
        <Block height={12} width="30%" />
        <Block height={28} width="65%" />
        <Block height={12} width="45%" />
        <View style={{ height: 8 }} />
        <Block height={6} />
      </View>
      <View style={{ gap: 12 }}>
        <Block height={18} width="35%" />
        <View style={s.card}>
          {Array.from({ length: rows }, (_, i) => (
            <View key={i} style={[s.row, i > 0 && s.ruled]}>
              <View style={{ flex: 1, gap: 8 }}>
                <Block height={14} width={i % 2 ? "50%" : "70%"} />
                <Block height={12} width="35%" />
              </View>
              <Block height={14} width={48} />
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = themed((c) => ({
  block: { backgroundColor: c.borderSubtle },
  list: { gap: 32 },
  card: { ...surface(c), overflow: "hidden" },
  row: { flexDirection: "row", gap: 16, alignItems: "center", padding: 20 },
  ruled: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
}));
