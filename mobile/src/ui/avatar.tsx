import { View } from "react-native";
import { Image } from "expo-image";
import { Text } from "./text";
import { useColors } from "./theme";

export function Avatar({ name, uri, size = 40 }: { name: string; uri?: string | null; size?: number }) {
  const c = useColors();
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bgSecondary, alignItems: "center", justifyContent: "center", overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} /> : <Text v={size > 56 ? "title1" : "label2"} color="textSecondary">{initials}</Text>}
    </View>
  );
}
