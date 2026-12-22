import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { Text } from "./text";

const PATTERN = /^(-?)([\d,]+)(\.\d+)?$/;

const formatters = new Map<number, Intl.NumberFormat>();

function grouping(decimals: number) {
  let formatter = formatters.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    formatters.set(decimals, formatter);
  }
  return formatter;
}

function format(n: number, decimals: number, grouped: boolean) {
  return grouped ? grouping(decimals).format(n) : n.toFixed(decimals);
}

function useCountUp(value: string) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    const m = PATTERN.exec(value);
    if (!m || reduced) {
      setShown(value);
      return;
    }
    const target = Number(`${m[1]}${m[2].replace(/,/g, "")}${m[3] ?? ""}`);
    const decimals = m[3] ? m[3].length - 1 : 0;
    const grouped = m[2].includes(",");
    const start = from.current;
    const began = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - began) / 450);
      const eased = 1 - (1 - t) ** 3;
      setShown(format(start + (target - start) * eased, decimals, grouped));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return shown;
}

export function Count({ value, ...props }: Omit<ComponentProps<typeof Text>, "children"> & { value: string | number }) {
  const text = String(value);
  const shown = useCountUp(text);
  return <Text num accessibilityLabel={text} {...props}>{shown}</Text>;
}
