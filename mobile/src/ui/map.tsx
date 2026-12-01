import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Svg, { Polyline } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { fit, unproject, viewport, zoomed, type Point, type View as MapView } from "@campus/core/map";
import { IconButton } from "./button";
import { Icon } from "./icon";
import { Text } from "./text";
import { themed, useColors } from "./theme";

const MARGIN = 256;

export type MapStop = Point & { id?: string; name?: string; mine?: boolean };
export type MapBus = Point & { id: string; label: string };

export function OsmMap({ stops = [], buses = [], draft, onPick, height = 300 }: { stops?: MapStop[]; buses?: MapBus[]; draft?: Point | null; onPick?: (p: Point) => void; height?: number }) {
  const s = useStyles();
  const c = useColors();
  const [width, setWidth] = useState(0);
  const [view, setView] = useState<MapView | null>(null);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const fitKey = [...stops, ...buses].map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");

  useEffect(() => {
    if (width) setView(fit([...stops, ...buses, ...(draft ? [draft] : [])], width, height));
  }, [fitKey, width, height]);

  const W = width + MARGIN * 2;
  const H = height + MARGIN * 2;
  const port = useMemo(() => (view ? viewport(view, W, H) : null), [view, W, H]);
  const at = (p: Point) => port!.screen(p);

  const commit = (x: number, y: number) => {
    setView((v) => (v ? { ...v, cx: v.cx - x, cy: v.cy - y } : v));
    dx.set(0);
    dy.set(0);
  };
  const pick = (x: number, y: number) => {
    if (!view || !onPick) return;
    onPick(unproject(view.cx - W / 2 + x, view.cy - H / 2 + y, view.z));
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      dx.set(e.translationX);
      dy.set(e.translationY);
    })
    .onEnd((e) => scheduleOnRN(commit, e.translationX, e.translationY));
  const tap = Gesture.Tap().onEnd((e) => scheduleOnRN(pick, e.x, e.y));
  const layer = useAnimatedStyle(() => ({ transform: [{ translateX: dx.get() }, { translateY: dy.get() }] }));

  return (
    <View style={[s.box, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible={!onPick} accessibilityLabel={`Map showing ${stops.length} stops${buses.length ? ` and ${buses.length} buses` : ""}`}>
      {port && view && (
        <GestureDetector gesture={onPick ? Gesture.Exclusive(pan, tap) : pan}>
          <Animated.View collapsable={false} style={[{ position: "absolute", left: -MARGIN, top: -MARGIN, width: W, height: H }, layer]}>
            {port.tiles.map((t) => (
              <Image key={t.key} source={{ uri: t.src, headers: { "User-Agent": "CampusSchoolApp/1.0" } }} style={{ position: "absolute", left: t.x, top: t.y, width: 256, height: 256 }} cachePolicy="disk" transition={120} />
            ))}
            <View style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} pointerEvents="none">
              {stops.length > 1 && (
                <Svg width={W} height={H} style={{ position: "absolute" }}>
                  <Polyline points={stops.map((p) => at(p)).map((p) => `${p.x},${p.y}`).join(" ")} stroke={c.brand} strokeWidth={3} strokeOpacity={0.7} fill="none" strokeLinejoin="round" />
                </Svg>
              )}
              {stops.map((p, i) => {
                const q = at(p);
                return <View key={p.id ?? i} style={[s.stop, p.mine && s.stopMine, { left: q.x - (p.mine ? 9 : 6), top: q.y - (p.mine ? 9 : 6) }]} />;
              })}
              {draft && (() => { const q = at(draft); return <View style={[s.draft, { left: q.x - 14, top: q.y - 28 }]}><Icon name="pin" size={28} color="error" /></View>; })()}
              {buses.map((b) => {
                const q = at(b);
                return (
                  <View key={b.id} style={[s.bus, { left: q.x - 18, top: q.y - 18 }]}>
                    <Icon name="bus" size={20} color="onInk" />
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </GestureDetector>
      )}
      <View style={s.zoom}>
        <IconButton icon="plus" label="Zoom in" tone="filled" onPress={() => setView((v) => (v ? zoomed(v, 1) : v))} />
        <IconButton icon="minus" label="Zoom out" tone="filled" onPress={() => setView((v) => (v ? zoomed(v, -1) : v))} />
      </View>
      <Text v="label3" color="textTertiary" style={s.credit}>© OpenStreetMap</Text>
    </View>
  );
}

const useStyles = themed((c) => ({
  box: { width: "100%", overflow: "hidden", borderRadius: 20, backgroundColor: c.bgSecondary, borderWidth: 1, borderColor: c.borderSubtle },
  stop: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: c.bg, borderWidth: 3, borderColor: c.brand },
  stopMine: { width: 18, height: 18, borderRadius: 9, backgroundColor: c.brand, borderColor: c.bg },
  draft: { position: "absolute" },
  bus: { position: "absolute", width: 36, height: 36, borderRadius: 18, backgroundColor: c.inkFill, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.bg },
  zoom: { position: "absolute", right: 10, top: 10, gap: 8 },
  credit: { position: "absolute", left: 10, bottom: 6 },
}));
