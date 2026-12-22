import { View } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { Face } from "./art";
import { useColors } from "./theme";

export function Avatar({ name, uri, size = 40, gender }: { name: string; uri?: string | null; size?: number; gender?: "male" | "female" | "other" | null }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bgSecondary, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={photo(uri)} style={{ width: size, height: size }} contentFit="cover" transition={150} /> : <Face name={name} size={size} gender={gender} />}
    </View>
  );
}
