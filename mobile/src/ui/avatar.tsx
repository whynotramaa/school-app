import { memo } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { createAvatar } from "inkfolk";
import { parse, SvgAst, type JsxAST } from "react-native-svg";
import { photo } from "~/lib/image";
import { hash, hueOf, useHues } from "./hue";
import { useColors, useScheme } from "./theme";

type Gender = "male" | "female" | "other" | null | undefined;

const LIMIT = 300;
const portraits = new Map<string, JsxAST | null>();
const HAIR = {
  male: ["crop", "spiky", "curls", "coils", "beanie", "waves"],
  female: ["waves", "bob", "bun", "long", "coils", "ponytail", "scarf"],
};

function portrait(name: string, gender: Gender) {
  const seed = (name.trim().toLowerCase() || "campus").slice(0, 128);
  const key = `${gender}:${seed}`;
  let ast = portraits.get(key);
  if (ast === undefined) {
    const looks = gender === "male" || gender === "female" ? HAIR[gender] : [...HAIR.male, ...HAIR.female];
    ast = parse(createAvatar({ seed, style: "ink", shape: "square", background: "transparent", motion: false, traits: { gender: "feminine", hair: looks[hash(seed) % looks.length], extra: "none" } }));
    if (portraits.size >= LIMIT) portraits.delete(portraits.keys().next().value!);
    portraits.set(key, ast);
  }
  return ast;
}

export const Avatar = memo(function Avatar({ name, uri, size = 40, gender }: { name: string; uri?: string | null; size?: number; gender?: Gender }) {
  const c = useColors();
  const hue = useHues()[hueOf(name)];
  const dark = useScheme() === "dark";
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: c.borderSubtle, backgroundColor: dark ? hue.solid : hue.tint, overflow: "hidden" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={photo(uri)} style={{ width: size - 2, height: size - 2 }} contentFit="cover" transition={150} /> : <SvgAst ast={portrait(name, gender)} override={{ width: size - 2, height: size - 2 }} />}
    </View>
  );
});
