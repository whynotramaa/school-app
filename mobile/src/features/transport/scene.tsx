import { useEffect } from "react";
import { View } from "react-native";
import Svg, { Path, Text as SvgText } from "react-native-svg";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import type { Vehicle } from "@campus/core/transport";
import { EASE_OUT, Press } from "~/ui";
import { bus, labelTransform, van, viewBox, type Drawing, type Part } from "./vehicles";

const BUILD: Record<Vehicle, () => Drawing> = { bus, van };
const built: Partial<Record<Vehicle, Drawing>> = {};
const drawingOf = (kind: Vehicle) => (built[kind] ??= BUILD[kind]());
const DRIVE = 40;

function Layer({ d, parts, w, h, labels }: { d: Drawing; parts: Part[]; w: number; h: number; labels?: boolean }) {
  return (
    <Svg width={w} height={h} viewBox={viewBox(d)} style={{ position: "absolute", left: 0, top: 0 }}>
      {d.shapes.filter((s) => parts.includes(s.part)).map((s, i) => <Path key={i} d={s.d} fill={s.fill} opacity={s.opacity ?? 1} />)}
      {labels && d.labels.map((l) => <SvgText key={l.text} transform={labelTransform(l)} fontFamily="Matter-700" fontSize={l.size} letterSpacing={l.size * 0.12} fill={l.color}>{l.text}</SvgText>)}
    </Svg>
  );
}

export function VehicleScene({ kind, active, width, label }: { kind: Vehicle; active: boolean; width: number; label: string }) {
  const d = drawingOf(kind);
  const reduced = useReducedMotion();
  const w = Math.min(width, d.width);
  const h = (w * d.height) / d.width;
  const enter = useSharedValue(active ? 1 : 0);
  const lift = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (!active) return;
    if (reduced) {
      enter.set(1);
      return;
    }
    enter.set(0);
    enter.set(withTiming(1, { duration: 700, easing: EASE_OUT }));
    glow.set(withDelay(450, withSequence(withTiming(1, { duration: 180 }), withDelay(500, withTiming(0, { duration: 500 })))));
  }, [active, reduced, enter, glow]);

  const ride = useAnimatedStyle(() => {
    const back = (1 - enter.get()) * DRIVE;
    return { opacity: 0.2 + enter.get() * 0.8, transform: [{ translateX: -back * 0.866 }, { translateY: -back * 0.5 + lift.get() }] };
  });
  const ground = useAnimatedStyle(() => ({ opacity: enter.get(), transform: [{ translateX: -(1 - enter.get()) * DRIVE * 0.866 }, { translateY: -(1 - enter.get()) * DRIVE * 0.5 }] }));
  const beams = useAnimatedStyle(() => ({ opacity: glow.get() }));

  function poke() {
    if (reduced) {
      glow.set(withSequence(withTiming(1, { duration: 1 }), withDelay(900, withTiming(0, { duration: 1 }))));
      return;
    }
    lift.set(withSequence(withTiming(-10, { duration: 140, easing: EASE_OUT }), withSpring(0, { damping: 9, stiffness: 180 })));
    glow.set(withSequence(withTiming(1, { duration: 160 }), withDelay(900, withTiming(0, { duration: 500 }))));
  }

  return (
    <Press onPress={poke} scaleTo={1} accessibilityLabel={label} accessibilityHint="Flashes the headlights" style={{ alignSelf: "center", width: w, height: h }}>
      <View pointerEvents="none" style={{ width: w, height: h }}>
        <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: w, height: h }, ground]}>
          <Layer d={d} parts={["shadow"]} w={w} h={h} />
        </Animated.View>
        <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: w, height: h }, ride]}>
          <Layer d={d} parts={["body", "wheels", "lights"]} w={w} h={h} labels />
          <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: w, height: h }, beams]}>
            <Layer d={d} parts={["beams"]} w={w} h={h} />
          </Animated.View>
        </Animated.View>
      </View>
    </Press>
  );
}
