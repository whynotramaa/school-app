import { memo } from "react";
import { parse, SvgAst, type JsxAST } from "react-native-svg";
import { PIKA } from "@campus/core/icons";
import { useColors, type ColorName } from "./theme";

const drawings = new Map<string, JsxAST | null>();

function drawing(name: string) {
  const known = name in PIKA ? name : "info";
  let ast = drawings.get(known);
  if (ast === undefined) {
    ast = parse(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${PIKA[known]}</svg>`);
    drawings.set(known, ast);
  }
  return ast;
}

export const Icon = memo(function Icon({ name, size = 20, color = "textPrimary", tint }: { name: string; size?: number; color?: ColorName; tint?: string }) {
  const c = useColors();
  return <SvgAst ast={drawing(name)} override={{ width: size, height: size, color: tint ?? c[color], accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" }} />;
});
