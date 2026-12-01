import { ActivityIndicator, View } from "react-native";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { themed, useColors, type ColorName } from "./theme";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "brand";
type Props = { label: string; onPress?: () => void; variant?: Variant; icon?: string; loading?: boolean; disabled?: boolean; size?: "md" | "lg" | "sm"; block?: boolean; grow?: boolean; accessibilityHint?: string };

const INK: Record<Variant, ColorName> = { primary: "onInk", secondary: "textPrimary", ghost: "brandText", danger: "onInk", brand: "onBrand" };

export function Button({ label, onPress, variant = "primary", icon, loading, disabled, size = "md", block, grow, accessibilityHint }: Props) {
  const s = useStyles();
  const c = useColors();
  const ink = INK[variant];
  return (
    <Press onPress={onPress} disabled={disabled || loading} accessibilityLabel={label} accessibilityHint={accessibilityHint} accessibilityState={{ busy: !!loading, disabled: !!(disabled || loading) }} style={[s.base, s[variant], s[size], block && s.block, grow && s.grow]}>
      {loading ? <ActivityIndicator size="small" color={c[ink]} /> : icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} color={ink} /> : null}
      <Text v={size === "lg" ? "title2" : size === "sm" ? "label2" : "label1"} color={ink} numberOfLines={1}>{label}</Text>
    </Press>
  );
}

export function IconButton({ icon, label, onPress, color = "textPrimary", tint, tone, disabled }: { icon: string; label: string; onPress: () => void; color?: ColorName; tint?: string; tone?: "plain" | "filled"; disabled?: boolean }) {
  const s = useStyles();
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} style={[s.icon, tone === "filled" && s.iconFilled]}>
      <Icon name={icon} size={20} color={color} tint={tint} />
    </Press>
  );
}

export function ButtonRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>{children}</View>;
}

const useStyles = themed((c) => ({
  base: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 999, paddingHorizontal: 20 },
  block: { alignSelf: "stretch" },
  grow: { flex: 1 },
  sm: { minHeight: 36, paddingHorizontal: 16 },
  md: { minHeight: 48 },
  lg: { minHeight: 56, paddingHorizontal: 32 },
  primary: { backgroundColor: c.inkFill },
  brand: { backgroundColor: c.brand },
  secondary: { backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderModerate },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: c.dangerFill },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  iconFilled: { backgroundColor: c.bgSecondary },
}));
