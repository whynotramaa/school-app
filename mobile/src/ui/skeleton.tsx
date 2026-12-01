import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { surface, themed, useColors } from "./theme";

export function Skeleton({ height = 16, width = "100%", radius = 8 }: { height?: number; width?: number | `${number}%`; radius?: number }) {
  const s = useStyles();
  const c = useColors();
  const reduced = useReducedMotion();
  const sweep = useSharedValue(-1);
  const [span, setSpan] = useState(0);
  useEffect(() => {
    if (!reduced) sweep.set(withRepeat(withTiming(1.4, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, false));
  }, [sweep, reduced]);
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: sweep.get() * span }] }));
  return (
    <View onLayout={(e) => setSpan(e.nativeEvent.layout.width)} style={[s.block, { height, width, borderRadius: radius }]}>
      {span > 0 && !reduced ? (
        <Animated.View style={[StyleSheet.absoluteFill, band]}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
                <Stop offset="0.5" stopColor={c.bg} stopOpacity={0.75} />
                <Stop offset="1" stopColor={c.bg} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width="100%" height="100%" fill="url(#shine)" />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  const s = useStyles();
  return (
    <View style={s.list} accessible accessibilityLabel="Loading" accessibilityRole="progressbar">
      <View style={s.card}>
        <View style={s.head}>
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton height={20} width="45%" />
            <Skeleton height={12} width="30%" />
          </View>
          <Skeleton height={56} width={56} radius={28} />
        </View>
        <View style={s.grid}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={s.cell}>
              <Skeleton height={92} radius={16} />
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <View style={s.head}>
          <Skeleton height={36} width={36} radius={12} />
          <Skeleton height={18} width="40%" />
        </View>
        <View style={s.card}>
          {Array.from({ length: rows }, (_, i) => (
            <View key={i} style={s.row}>
              <Skeleton height={40} width={40} radius={20} />
              <View style={{ flex: 1, gap: 8 }}>
                <Skeleton height={14} width={i % 2 ? "50%" : "70%"} />
                <Skeleton height={12} width="35%" />
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((c) => ({
  block: { backgroundColor: c.bgSecondary, overflow: "hidden" },
  list: { gap: 32 },
  card: { ...surface(c), padding: 20, gap: 20 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cell: { flexBasis: "45%", flexGrow: 1 },
  row: { flexDirection: "row", gap: 16, alignItems: "center" },
}));
