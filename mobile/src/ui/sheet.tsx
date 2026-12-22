import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAvoidingView, useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Text } from "./text";
import { themed } from "./theme";

const OFF = 900;

type Props = { open: boolean; onClose: () => void; title?: string; description?: string; children: ReactNode; footer?: ReactNode; scroll?: boolean };

export function Sheet(props: Props) {
  const [mounted, setMounted] = useState(props.open);
  if (props.open && !mounted) setMounted(true);
  return mounted ? <Panel {...props} setMounted={setMounted} /> : null;
}

function Panel({ open, onClose, title, description, children, footer, scroll = true, setMounted }: Props & { setMounted: (mounted: boolean) => void }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { progress } = useReanimatedKeyboardAnimation();
  const reduced = useReducedMotion();
  const y = useSharedValue(OFF);
  const scrim = useSharedValue(0);

  useEffect(() => {
    if (open) {
      scrim.set(withTiming(1, { duration: 220 }));
      y.set(reduced ? 0 : withSpring(0, { duration: 300, dampingRatio: 0.9 }));
    } else {
      scrim.set(withTiming(0, { duration: 180 }));
      y.set(withTiming(OFF, { duration: reduced ? 0 : 220 }, (done) => done && scheduleOnRN(setMounted, false)));
    }
  }, [open, reduced, scrim, y, setMounted]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => y.set(e.translationY > 0 ? e.translationY : e.translationY / 6))
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(onClose);
      else y.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: e.velocityY }));
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }], paddingBottom: interpolate(progress.get(), [0, 1], [Math.max(insets.bottom, 16), 12]) }));
  const shade = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  const Body = scroll ? ScrollView : View;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, s.scrim, shade]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" style={s.dock} pointerEvents="box-none">
          <Animated.View style={[s.panel, panel]} accessibilityViewIsModal>
            <GestureDetector gesture={pan}>
              <View collapsable={false} style={s.grabZone}>
                <View style={s.grabber} />
                {title && <Text v="title1" accessibilityRole="header">{title}</Text>}
                {description && <Text v="body2" color="textSecondary">{description}</Text>}
              </View>
            </GestureDetector>
            <Body style={s.body} contentContainerStyle={scroll ? s.content : undefined} keyboardShouldPersistTaps="handled">
              {scroll ? children : <View style={s.content}>{children}</View>}
            </Body>
            {footer && <View style={s.footer}>{footer}</View>}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = themed((c) => ({
  scrim: { backgroundColor: c.scrim },
  dock: { flex: 1, justifyContent: "flex-end" },
  panel: { backgroundColor: c.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: "92%" },
  grabZone: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 8, gap: 8 },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: c.borderIntense, marginBottom: 12 },
  body: { flexGrow: 0 },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, gap: 24 },
  footer: { flexDirection: "row", gap: 12, paddingHorizontal: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.borderSubtle },
}));
