import { SvgXml } from "react-native-svg";
import { PIKA } from "@campus/core/icons";
import { useColors, type ColorName } from "./theme";

export function Icon({ name, size = 20, color = "textPrimary", tint }: { name: string; size?: number; color?: ColorName; tint?: string }) {
  const c = useColors();
  const body = PIKA[name] ?? PIKA.info;
  return <SvgXml xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`} width={size} height={size} color={tint ?? c[color]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}
