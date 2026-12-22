import { createContext, createElement, useContext, type ReactNode } from "react";
import { Platform, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { Easing } from "react-native-reanimated";
import { COLORS, EASING, PASTELS, TYPE, type TypeName } from "@campus/core/tokens";

export type Colors = { [K in keyof (typeof COLORS)["light"]]: string };
export type ColorName = keyof Colors;

export const FONTS = {
  "Matter-400": require("../../assets/fonts/Matter-400.ttf"),
  "Matter-500": require("../../assets/fonts/Matter-500.ttf"),
  "Matter-600": require("../../assets/fonts/Matter-600.ttf"),
  "Matter-700": require("../../assets/fonts/Matter-700.ttf"),
  "SeasonMix-500": require("../../assets/fonts/SeasonMix-500.ttf"),
  "SeasonMix-600": require("../../assets/fonts/SeasonMix-600.ttf"),
};

export const serif: TextStyle = { fontFamily: "SeasonMix-500" };
export const figure: TextStyle = { fontFamily: "SeasonMix-600" };

export const EASE_OUT = Easing.bezier(...EASING.out);
export const EASE_IN_OUT = Easing.bezier(...EASING.inOut);

const Scheme = createContext<"light" | "dark">("light");

export function SchemeProvider({ children }: { children: ReactNode }) {
  return createElement(Scheme, { value: useColorScheme() === "dark" ? "dark" : "light" }, children);
}

export const useScheme = () => useContext(Scheme);

export function useColors(): Colors {
  return COLORS[useScheme()];
}

export function usePastel() {
  const set = PASTELS[useScheme()];
  return (i: number) => set[((i % set.length) + set.length) % set.length];
}

export function font(weight: 400 | 500 | 600 | 700) {
  return `Matter-${weight}`;
}

export const type = Object.fromEntries(
  (Object.keys(TYPE) as TypeName[]).map((name) => {
    const t = TYPE[name];
    const floor = t.family === "serif" ? 1.22 : /^(headline|title|moment)/.test(name) ? 1.3 : 0;
    return [name, { fontFamily: t.family === "serif" ? "SeasonMix-500" : font(t.weight), fontSize: t.size, lineHeight: Math.round(t.size * Math.max(t.lineHeight, floor)), letterSpacing: t.tracking * t.size }];
  }),
) as Record<TypeName, { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing: number }>;

export const textBase: TextStyle = Platform.select<TextStyle>({ android: { includeFontPadding: false, textAlignVertical: "center" }, default: {} });

export function surface(c: Colors, radius = 24): ViewStyle {
  return { backgroundColor: c.bg, borderRadius: radius, borderWidth: 1, borderColor: c.borderSubtle };
}

type Styles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function themed<T extends Styles>(build: (c: Colors) => T & Styles) {
  const cache = new WeakMap<Colors, Readonly<T>>();
  return function useStyles() {
    const c = useColors();
    let styles = cache.get(c);
    if (!styles) {
      styles = StyleSheet.create(build(c));
      cache.set(c, styles);
    }
    return styles;
  };
}
