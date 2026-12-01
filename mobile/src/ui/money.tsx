import { View } from "react-native";
import { formatPaisa } from "@campus/core/money";
import { Text } from "./text";
import { figure, type ColorName } from "./theme";
import type { TypeName } from "@campus/core/tokens";

export function moneyParts(paisa: number) {
  const full = formatPaisa(paisa);
  const i = full.indexOf(" ");
  return { prefix: full.slice(0, i), digits: full.slice(i + 1) };
}

const trim = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, "");

export function compactRupees(paisa: number) {
  const r = Math.abs(paisa) / 100;
  const sign = paisa < 0 ? "-" : "";
  const value = r >= 1e7 ? `${trim(r / 1e7)}Cr` : r >= 1e5 ? `${trim(r / 1e5)}L` : r >= 1e3 ? `${trim(r / 1e3)}K` : trim(r);
  return { prefix: moneyParts(paisa).prefix, value: sign + value };
}

export function Money({ paisa, v = "headline2", prefixV = "title2", color = "textPrimary", prefix = true }: { paisa: number; v?: TypeName; prefixV?: TypeName; color?: ColorName; prefix?: boolean }) {
  const { prefix: symbol, digits } = moneyParts(paisa);
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }} accessible accessibilityLabel={formatPaisa(paisa)}>
      {prefix ? <Text v={prefixV} color="textTertiary">{symbol}</Text> : null}
      <Text v={v} color={color} num style={figure}>{digits}</Text>
    </View>
  );
}
