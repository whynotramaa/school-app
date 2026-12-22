import { memo } from "react";
import { parse, SvgAst, type JsxAST } from "react-native-svg";
import { RUNE, RUNE_FILLED } from "@campus/core/rune";
import { useColors, type ColorName } from "./theme";

const drawings = new Map<string, JsxAST | null>();

function drawing(name: string, filled: boolean) {
  const markup = (filled && RUNE_FILLED[name]) || RUNE[name] || RUNE.info;
  let ast = drawings.get(markup);
  if (ast === undefined) {
    ast = parse(`<svg viewBox="0 0 24 24">${markup}</svg>`);
    drawings.set(markup, ast);
  }
  return ast;
}

export const Icon = memo(function Icon({ name, size = 20, color = "textPrimary", tint, filled = false }: { name: string; size?: number; color?: ColorName; tint?: string; filled?: boolean }) {
  const c = useColors();
  return <SvgAst ast={drawing(name, filled)} override={{ width: size, height: size, color: tint ?? c[color], accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" }} />;
});
