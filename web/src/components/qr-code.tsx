import { qrPath } from "@campus/core/qr";

export function QrCode({ value, className, label }: { value: string; className?: string; label: string }) {
  const { size, d } = qrPath(value);
  return (
    <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} className={className} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
