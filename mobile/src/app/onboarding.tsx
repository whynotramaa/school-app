import { useEffect, useRef, useState } from "react";
import { ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookDoodle, BusDoodle, CheckDoodle } from "~/features/auth/doodles";
import { finishOnboarding } from "~/features/auth/onboarding";
import { Button, EASE_OUT, Press, Text, useColors } from "~/ui";

const PAGES = [
  { title: "Your whole school, in one place", body: "Attendance, fees, exams and notices for every role.", Art: CheckDoodle },
  { title: "Today, at a glance", body: "See what needs you first, the moment you open it.", Art: BookDoodle },
  { title: "Parents stay in the loop", body: "Notices, homework and bus updates reach every home.", Art: BusDoodle },
];

function Dot({ on }: { on: boolean }) {
  const c = useColors();
  const w = useSharedValue(on ? 18 : 6);
  useEffect(() => {
    w.set(withTiming(on ? 18 : 6, { duration: 200, easing: EASE_OUT }));
  }, [on, w]);
  const style = useAnimatedStyle(() => ({ width: w.get() }));
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: on ? c.inkFill : c.borderModerate }, style]} />;
}

export default function Onboarding() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  function next() {
    if (last) return finishOnboarding();
    scroll.current?.scrollTo({ x: (page + 1) * width, animated: true });
    setPage(page + 1);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bgCanvas }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, alignItems: "flex-end", minHeight: insets.top + 56 }}>
        {!last && (
          <Press onPress={finishOnboarding} accessibilityLabel="Skip" style={{ paddingVertical: 12, paddingHorizontal: 12 }}>
            <Text v="label1" color="textSecondary">Skip</Text>
          </Press>
        )}
      </View>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} scrollEventThrottle={16} style={{ flex: 1 }}>
        {PAGES.map((p) => (
          <View key={p.title} style={{ width, paddingHorizontal: 32, alignItems: "center", justifyContent: "center", gap: 40 }}>
            <Animated.View entering={FadeInDown.duration(320).easing(EASE_OUT)}>
              <p.Art size={Math.min(width - 64, 260)} />
            </Animated.View>
            <View style={{ gap: 12, alignItems: "center" }}>
              <Text v="moment1" center accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42 }}>{p.title}</Text>
              <Text v="body1" color="textSecondary" center>{p.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: insets.bottom + 24, gap: 32 }}>
        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 }} accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}>
          {PAGES.map((p, i) => (
            <Dot key={p.title} on={i === page} />
          ))}
        </View>
        <Button label={last ? "Get started" : "Continue"} size="lg" onPress={next} block />
      </View>
    </View>
  );
}
