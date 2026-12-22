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
      <View style={s.card}>
        <View style={s.head}>
          <View style={{ flex: 1, gap: 8 }}>
            <Block height={20} width="45%" />
            <Block height={12} width="30%" />
          </View>
          <Block height={56} width={56} radius={28} />
        </View>
        <View style={s.grid}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={s.cell}>
              <Block height={92} radius={16} />
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <View style={s.head}>
          <Block height={36} width={36} radius={12} />
          <Block height={18} width="40%" />
        </View>
        <View style={s.card}>
          {Array.from({ length: rows }, (_, i) => (
            <View key={i} style={s.row}>
              <Block height={40} width={40} radius={20} />
              <View style={{ flex: 1, gap: 8 }}>
                <Block height={14} width={i % 2 ? "50%" : "70%"} />
                <Block height={12} width="35%" />
              </View>
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = themed((c) => ({
  block: { backgroundColor: c.bgSecondary },
  list: { gap: 32 },
  card: { ...surface(c), padding: 20, gap: 20 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cell: { flexBasis: "45%", flexGrow: 1 },
  row: { flexDirection: "row", gap: 16, alignItems: "center" },
}));
