import { View, type StyleProp, type ViewStyle } from "react-native";
import { STATUS, type Status, type Tone } from "@campus/core/ui";
import { Icon } from "./icon";
import { Text } from "./text";
import { useColors, type ColorName } from "./theme";

const TONE: Record<Tone, [bg: ColorName, fg: ColorName]> = {
  success: ["successTint", "successText"],
  warning: ["warningTint", "warningText"],
  error: ["errorTint", "errorText"],
  brand: ["brandTint", "brandText"],
  neutral: ["bgSecondary", "textSecondary"],
};

export function Pill({ status, label, tone, style }: { status?: Status; label?: string; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const [t, icon, text] = status ? STATUS[status] : [tone ?? "neutral", null, ""];
  const resolved = tone ?? t;
  const [bg, fg] = TONE[resolved];
  return (
    <View
      style={[{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: c[bg], borderWidth: 1, borderColor: resolved === "neutral" ? c.borderSubtle : "transparent" }, style]}
      accessible
      accessibilityLabel={label ?? text}
    >
      {icon && resolved === "error" && <Icon name={icon} size={13} color={fg} />}
      <Text v="label3" color={fg} numberOfLines={1}>{label ?? text}</Text>
    </View>
  );
}
