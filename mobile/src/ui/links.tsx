import { View } from "react-native";
import { IconTile } from "./hue";
import { Press } from "./press";
import { Text } from "./text";
import { surface, themed } from "./theme";

export type LinkItem = { label: string; icon: string; onPress: () => void };

export function LinkGrid({ items }: { items: LinkItem[] }) {
  const s = useStyles();
  return (
    <View style={s.grid}>
      {items.map((it) => (
        <View key={it.label} style={s.cell}>
          <Press onPress={it.onPress} accessibilityLabel={it.label} style={s.link}>
            <IconTile icon={it.icon} />
            <Text v="label1" numberOfLines={2} style={{ flex: 1 }}>{it.label}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed((c) => ({
  grid: { ...surface(c), flexDirection: "row", flexWrap: "wrap", overflow: "hidden" },
  cell: { flexGrow: 1, flexBasis: "45%", borderTopWidth: 1, borderLeftWidth: 1, borderColor: c.borderSubtle, marginTop: -1, marginLeft: -1 },
  link: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingHorizontal: 16, paddingVertical: 12 },
}));
