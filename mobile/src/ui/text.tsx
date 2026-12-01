import { Text as RNText, type TextProps } from "react-native";
import type { TypeName } from "@campus/core/tokens";
import { textBase, type, useColors, type ColorName } from "./theme";

export function Text({ v = "body2", color = "textPrimary", center, num, style, ...props }: TextProps & { v?: TypeName; color?: ColorName; center?: boolean; num?: boolean }) {
  const c = useColors();
  return <RNText maxFontSizeMultiplier={1.6} {...props} style={[textBase, type[v], { color: c[color] }, center && { textAlign: "center" }, num && { fontVariant: ["tabular-nums"] }, style]} />;
}
