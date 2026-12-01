import Svg, { Path, Rect } from "react-native-svg";
import { qrPath } from "@campus/core/qr";

export function QrCode({ value, size, label }: { value: string; size: number; label: string }) {
  const { size: n, d } = qrPath(value);
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} shapeRendering="crispEdges" accessibilityLabel={label} accessibilityRole="image">
      <Rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <Path d={d} fill="#000" />
    </Svg>
  );
}
