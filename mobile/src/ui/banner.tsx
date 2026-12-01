import type { ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "./icon";
import { Text } from "./text";
import { themed, type ColorName } from "./theme";

type Tone = "info" | "success" | "warning" | "error";
const MAP: Record<Tone, { icon: string; fg: ColorName; bg: "brandTint" | "successTint" | "warningTint" | "errorTint" }> = {
  info: { icon: "info", fg: "brandText", bg: "brandTint" },
  success: { icon: "check-circle", fg: "successText", bg: "successTint" },
  warning: { icon: "alert", fg: "warningText", bg: "warningTint" },
  error: { icon: "alert", fg: "errorText", bg: "errorTint" },
};

export function Banner({ tone = "info", title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }) {
  const s = useStyles();
  const m = MAP[tone];
  return (
    <View style={[s.banner, s[m.bg]]} accessibilityRole={tone === "error" ? "alert" : "summary"}>
      <Icon name={m.icon} size={20} color={m.fg} />
      <View style={s.body}>
        {title && <Text v="label1" color={m.fg}>{title}</Text>}
        {typeof children === "string" ? <Text v="body3" color={m.fg}>{children}</Text> : children}
        {action}
      </View>
    </View>
  );
}

const useStyles = themed((c) => ({
  banner: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 16 },
  body: { flex: 1, gap: 4 },
  brandTint: { backgroundColor: c.brandTint },
  successTint: { backgroundColor: c.successTint },
  warningTint: { backgroundColor: c.warningTint },
  errorTint: { backgroundColor: c.errorTint },
}));
