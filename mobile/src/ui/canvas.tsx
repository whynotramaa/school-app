import type { ReactNode } from "react";
import { View } from "react-native";
import { useColors } from "./theme";

export function Canvas({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View collapsable={false} style={{ flex: 1, backgroundColor: c.bgCanvas }}>{children}</View>;
}
