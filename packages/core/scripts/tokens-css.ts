import { writeFileSync } from "node:fs";
import { COLORS, CSS_ONLY, DURATION, EASING, RADIUS, SPACE, TYPE } from "../src/tokens";

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const vars = (o: Record<string, string | number>, prefix = "", unit = "") => Object.entries(o).map(([k, v]) => `  --${prefix}${kebab(k)}: ${v}${unit};`).join("\n");
const scheme = (name: "light" | "dark") => `${vars(COLORS[name])}\n${vars(CSS_ONLY[name])}`;
const family = { sans: "var(--font-sans)", serif: "var(--font-serif)" };
const type = Object.entries(TYPE)
  .map(([k, t]) => `.${k} { font-family: ${family[t.family]}; font-size: ${t.size}px; line-height: ${t.lineHeight}; font-weight: ${t.weight};${t.tracking ? ` letter-spacing: ${t.tracking}em;` : ""} }`)
  .join("\n");

const css = `:root, [data-theme="light"] {
${scheme("light")}
}
[data-theme="dark"] {
${scheme("dark")}
  color-scheme: dark;
}
:root {
${vars(SPACE, "space-", "px")}
${vars(RADIUS, "radius-", "px")}
${vars(Object.fromEntries(Object.entries(DURATION).map(([k, v]) => [k, `${v}ms`])), "dur-")}
${vars(Object.fromEntries(Object.entries(EASING).map(([k, v]) => [k, `cubic-bezier(${v.join(", ")})`])), "ease-")}
  --font-sans: "Matter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-serif: "Season Mix", Georgia, "Times New Roman", serif;
}
${type}
`;

writeFileSync(new URL("../../../web/src/campus/tokens.css", import.meta.url), css);
