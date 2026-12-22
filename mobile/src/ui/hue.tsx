import { View } from "react-native";
import { HUES, type HueName } from "@campus/core/tokens";
import { Icon } from "./icon";
import { useColors, useScheme, type ColorName } from "./theme";

export type { HueName };

const NAMES = Object.keys(HUES.light) as HueName[];

const SUBJECTS: [RegExp, HueName][] = [
  [/math|statistic|computer/, "sky"],
  [/social|history|geograph|business/, "peach"],
  [/science|physics|chemis|biolog|health|environment/, "mint"],
  [/english|moral|econom/, "lilac"],
  [/nepali|language|music/, "rose"],
  [/draw|art|account/, "butter"],
];

const ICON_HUES: Record<string, HueName> = {
  timetable: "lilac", book: "butter", diary: "rose", bus: "sky", clipboard: "mint", award: "butter", wallet: "peach", leaf: "sky", calendar: "rose", gallery: "lilac",
  away: "peach", file: "lilac", users: "sky", user: "mint", door: "mint", message: "lilac", shield: "mint", certificate: "butter", chart: "lilac", settings: "rose",
  trend: "mint", exit: "peach", infirmary: "rose", refund: "butter", alert: "peach", lock: "lilac", megaphone: "rose", layers: "mint", clock: "sky", building: "peach",
  "check-circle": "mint", info: "sky", search: "sky", tick: "mint", image: "sky", camera: "peach", monitor: "sky", link: "lilac",
};

export function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mix(h: number) {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export const hueOf = (text: string): HueName => NAMES[Math.floor((mix(hash(text.trim().toLowerCase())) / 2 ** 32) * NAMES.length)];

export function subjectHue(subject: string): HueName {
  const name = subject.toLowerCase();
  return SUBJECTS.find(([match]) => match.test(name))?.[1] ?? hueOf(name);
}

export const useHues = () => HUES[useScheme()];

export function IconTile({ icon, size = 36, color }: { icon: string; size?: number; color?: ColorName }) {
  const c = useColors();
  const hue = useHues()[ICON_HUES[icon] ?? hueOf(icon)];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, alignItems: "center", justifyContent: "center", backgroundColor: hue.tint }}>
      <Icon name={icon} size={Math.round(size * 0.56)} tint={color ? c[color] : hue.ink} />
    </View>
  );
}

export function HueBar({ hue, height = 20 }: { hue: HueName; height?: number }) {
  return <View style={{ width: 4, height, borderRadius: 2, backgroundColor: useHues()[hue].solid }} />;
}
