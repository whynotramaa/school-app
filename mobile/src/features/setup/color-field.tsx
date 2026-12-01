import { View } from "react-native";
import { TextField } from "~/ui";

const HEX = /^#[0-9a-fA-F]{6}$/;

export function ColorField({ label, value, onChange, error, editable = true }: { label: string; value: string; onChange: (v: string) => void; error?: string; editable?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
      <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 48, height: 48, borderRadius: 12, marginBottom: 4, backgroundColor: HEX.test(value) ? value : "transparent" }} />
      <View style={{ flex: 1 }}><TextField label={label} placeholder="#349dff" autoCapitalize="none" autoCorrect={false} value={value} onChangeText={onChange} error={error} editable={editable} /></View>
    </View>
  );
}
