import type { ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { haptic } from "./haptics";
import { EASE_OUT } from "./theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; children: ReactNode; scaleTo?: number; feedback?: "tap" | "select" | "none" };

export function Press({ style, children, scaleTo = 0.97, feedback = "none", onPressIn, onPressOut, onPress, disabled, dim = true, ...props }: Props & { dim?: boolean }) {
  const scale = useSharedValue(1);
  const reduced = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      pressRetentionOffset={16}
      disabled={disabled}
      {...props}
      onPressIn={(e) => {
        if (!reduced) scale.set(withTiming(scaleTo, { duration: 110, easing: EASE_OUT }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, { duration: 160, easing: EASE_OUT }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feedback !== "none") haptic[feedback]();
        onPress?.(e);
      }}
      style={[style, animated, disabled && dim && { opacity: 0.5 }]}
    >
      {children}
    </AnimatedPressable>
  );
}
