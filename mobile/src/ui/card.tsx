import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { Art } from "./art";
import { Icon } from "./icon";
import { Press } from "./press";
import { Text } from "./text";
import { surface, themed } from "./theme";

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const s = useStyles();
  return <View style={[s.card, padded && s.padded, style]}>{children}</View>;
}

export function Section({ title, action, children, description, art }: { title?: string; description?: string; action?: ReactNode; children: ReactNode; art?: string }) {
  const s = useStyles();
  return (
    <View style={s.section}>
      {(title || action) && (
        <View style={[s.head, !!art && { alignItems: "center" }]}>
          {art ? <Art name={art} size={36} pop /> : null}
          <View style={{ flex: 1, gap: 4 }}>
            {title && <Text v="title1" accessibilityRole="header">{title}</Text>}
            {description && <Text v="body3" color="textSecondary">{description}</Text>}
          </View>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}

export function Divider() {
  const s = useStyles();
  return <View style={s.divider} />;
}

export function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={{ gap: 4, flexBasis: "45%", flexGrow: 1 }}>
      <Text v="label3" color="textTertiary">{label}</Text>
      {typeof value === "string" || typeof value === "number" ? <Text v="body2">{value}</Text> : value}
    </View>
  );
}

export function SeeAll({ label = "See all", icon, onPress }: { label?: string; icon?: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} scaleTo={0.97} accessibilityLabel={label} hitSlop={12} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      {icon ? <Icon name={icon} size={16} color="textTertiary" /> : null}
      <Text v="label2" color="textTertiary">{label}</Text>
    </Press>
  );
}

export function Facts({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 20, columnGap: 20 }}>{children}</View>;
}

const useStyles = themed((c) => ({
  card: surface(c),
  padded: { padding: 20, gap: 16 },
  section: { gap: 12 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  divider: { height: 1, backgroundColor: c.borderSubtle },
}));
