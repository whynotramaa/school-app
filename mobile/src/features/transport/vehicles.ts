export type Part = "body" | "wheels" | "beams" | "lights" | "shadow";
export type Shape = { d: string; fill: string; part: Part; opacity?: number };
export type Label = { text: string; x: number; y: number; z: number; size: number; color: string };
export type Drawing = { shapes: Shape[]; labels: Label[]; width: number; height: number; ox: number; oy: number; scale: number };

const C = Math.cos(Math.PI / 6);
const S = 0.5;

function project(x: number, y: number, z: number): [number, number] {
  return [(x - y) * C, (x + y) * S - z];
}

function poly(points: [number, number, number][]) {
  return points.map(([x, y, z], i) => {
    const [sx, sy] = project(x, y, z);
    return `${i ? "L" : "M"}${sx.toFixed(3)} ${sy.toFixed(3)}`;
  }).join(" ") + " Z";
}

const sideY = (y: number, x0: number, x1: number, z0: number, z1: number) => poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
const sideX = (x: number, y0: number, y1: number, z0: number, z1: number) => poly([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);
const flat = (z: number, x0: number, x1: number, y0: number, y1: number) => poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);

function wheel(cx: number, y: number, cz: number, r: number) {
  const ring = (rr: number, yy: number) =>
    poly(Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      return [cx + rr * Math.cos(t), yy, cz + rr * Math.sin(t)] as [number, number, number];
    }));
  return [
    { d: ring(r * 1.12, y - 0.02), fill: "#2a2a2f", part: "body" as const },
    { d: ring(r, y + 0.16), fill: "#18181b", part: "wheels" as const },
    { d: ring(r * 0.5, y + 0.18), fill: "#d4d4d8", part: "wheels" as const },
    { d: ring(r * 0.22, y + 0.19), fill: "#71717a", part: "wheels" as const },
  ];
}

function frame(shapes: Shape[], labels: Label[], scale: number): Drawing {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const s of shapes) {
    for (const m of s.d.matchAll(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g)) {
      xs.push(Number(m[1]));
      ys.push(Number(m[2]));
    }
  }
  const pad = 0.6;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  return { shapes, labels, width: (Math.max(...xs) + pad - minX) * scale, height: (Math.max(...ys) + pad - minY) * scale, ox: -minX, oy: -minY, scale };
}

export function bus(): Drawing {
  const L = 10;
  const W = 3.2;
  const z0 = 0.7;
  const H = 4;
  const glass = "#24303d";
  const shine = "#3b4b5c";
  const windows: Shape[] = [];
  for (let i = 0; i < 6; i++) {
    const x0 = 0.8 + i * 1.22;
    windows.push({ d: sideY(W, x0, x0 + 1.02, 2.55, 3.55), fill: glass, part: "body" });
    windows.push({ d: poly([[x0 + 0.12, W, 3.45], [x0 + 0.42, W, 3.45], [x0 + 0.18, W, 2.65], [x0 + 0.06, W, 2.65]]), fill: shine, part: "body" });
  }
  const shapes: Shape[] = [
    { d: flat(0, -0.4, L + 0.6, -0.2, W + 0.5), fill: "#18181b", part: "shadow", opacity: 0.08 },
    { d: sideY(W, 0, L, z0, H), fill: "#ffd84a", part: "body" },
    { d: sideX(L, 0, W, z0, H), fill: "#f0c43a", part: "body" },
    { d: flat(H, 0, L, 0, W), fill: "#fff1a3", part: "body" },
    { d: flat(H + 0.22, 0.35, L - 0.35, 0.3, W - 0.3), fill: "#fff8cf", part: "body" },
    { d: sideY(W - 0.3, 0.35, L - 0.35, H, H + 0.22), fill: "#f6e27e", part: "body" },
    { d: sideX(L - 0.35, 0.3, W - 0.3, H, H + 0.22), fill: "#e9cf62", part: "body" },
    { d: sideY(W, 0, L, 2.05, 2.25), fill: "#18181b", part: "body" },
    { d: sideY(W, 0, L, 1.05, 1.15), fill: "#18181b", part: "body", opacity: 0.85 },
    { d: sideX(L, 0, W, 2.05, 2.25), fill: "#18181b", part: "body" },
    ...windows,
    { d: sideY(W, 8.55, 9.55, 0.85, 3.55), fill: "#e7bd34", part: "body" },
    { d: sideY(W, 8.68, 9.42, 2.55, 3.45), fill: glass, part: "body" },
    { d: sideY(W, 8.68, 9.42, 1.3, 2.0), fill: glass, part: "body" },
    { d: sideX(L, 0.3, W - 0.3, 2.5, 3.7), fill: glass, part: "body" },
    { d: poly([[L, 0.55, 3.6], [L, 1.0, 3.6], [L, 0.75, 2.6], [L, 0.45, 2.6]]), fill: shine, part: "body" },
    { d: sideX(L, 0.25, W - 0.25, z0, z0 + 0.32), fill: "#27272a", part: "body" },
    { d: sideX(L, 1.15, W - 1.15, 1.25, 1.85), fill: "#d9ad2c", part: "body" },
    { d: sideX(L, 0.5, W - 0.5, 3.78, 3.92), fill: "#18181b", part: "body", opacity: 0.85 },
    ...wheel(2.1, W, z0, 0.78),
    ...wheel(8.0, W, z0, 0.78),
    { d: poly([[L, 0.3, 1.1], [L + 2.6, -0.35, 0.02], [L + 2.6, 1.6, 0.02], [L, 0.95, 1.1]]), fill: "#fff6a0", part: "beams", opacity: 0.6 },
    { d: poly([[L, W - 0.95, 1.1], [L + 2.6, W - 0.6, 0.02], [L + 2.6, W + 1.35, 0.02], [L, W - 0.3, 1.1]]), fill: "#fff6a0", part: "beams", opacity: 0.6 },
    { d: sideX(L, 0.3, 0.95, 0.95, 1.4), fill: "#fffdb4", part: "lights" },
    { d: sideX(L, W - 0.95, W - 0.3, 0.95, 1.4), fill: "#fffdb4", part: "lights" },
    { d: sideY(W, 0.12, 0.42, 1.3, 1.9), fill: "#e8590c", part: "lights" },
  ];
  return frame(shapes, [{ text: "SCHOOL BUS", x: 3.15, y: W, z: 1.42, size: 0.5, color: "#18181b" }], 22);
}

export function van(): Drawing {
  const L = 6.6;
  const W = 2.8;
  const z0 = 0.55;
  const H = 3.0;
  const nose = 5.3;
  const hood = 1.75;
  const glass = "#24303d";
  const shine = "#3b4b5c";
  const shapes: Shape[] = [
    { d: flat(0, -0.4, L + 0.5, -0.2, W + 0.45), fill: "#18181b", part: "shadow", opacity: 0.08 },
    { d: poly([[0, W, z0], [L, W, z0], [L, W, hood], [nose + 0.75, W, hood], [nose, W, H], [0, W, H]]), fill: "#f3f5f8", part: "body" },
    { d: sideX(L, 0, W, z0, hood), fill: "#dfe5ec", part: "body" },
    { d: flat(hood, nose + 0.75, L, 0, W), fill: "#ffffff", part: "body" },
    { d: poly([[nose, 0, H], [nose, W, H], [nose + 0.75, W, hood], [nose + 0.75, 0, hood]]), fill: "#3a4859", part: "body" },
    { d: poly([[nose, 0, H], [nose, W, H], [nose + 0.08, W, H - 0.12], [nose + 0.08, 0, H - 0.12]]), fill: "#dfe5ec", part: "body" },
    { d: poly([[nose + 0.12, 0.35, H - 0.12], [nose + 0.12, 0.8, H - 0.12], [nose + 0.62, 0.55, hood + 0.15], [nose + 0.62, 0.3, hood + 0.15]]), fill: shine, part: "body" },
    { d: flat(H, 0, nose, 0, W), fill: "#ffffff", part: "body" },
    { d: flat(H + 0.12, 0.6, 4.4, 0.45, W - 0.45), fill: "#e8edf3", part: "body" },
    { d: sideY(W - 0.45, 0.6, 4.4, H, H + 0.12), fill: "#d5dce5", part: "body" },
    { d: sideX(4.4, 0.45, W - 0.45, H, H + 0.12), fill: "#c9d1db", part: "body" },
    { d: sideY(W, 0, L, 1.25, 1.5), fill: "#349dff", part: "body" },
    { d: sideX(L, 0, W, 1.25, 1.5), fill: "#1f8af0", part: "body" },
    { d: sideY(W, 0.45, 1.75, 1.95, 2.65), fill: glass, part: "body" },
    { d: sideY(W, 2.0, 3.6, 1.95, 2.65), fill: glass, part: "body" },
    { d: poly([[3.85, W, 1.95], [nose + 0.45, W, 1.95], [nose, W, 2.65], [3.85, W, 2.65]]), fill: glass, part: "body" },
    { d: poly([[0.6, W, 2.55], [0.9, W, 2.55], [0.75, W, 2.05], [0.62, W, 2.05]]), fill: shine, part: "body" },
    { d: poly([[2.15, W, 2.55], [2.45, W, 2.55], [2.3, W, 2.05], [2.17, W, 2.05]]), fill: shine, part: "body" },
    { d: sideY(W, 1.88, 1.92, 0.7, 2.85), fill: "#c3cbd6", part: "body" },
    { d: sideY(W, 3.72, 3.76, 0.7, 2.85), fill: "#c3cbd6", part: "body" },
    { d: sideY(W, 3.3, 3.55, 1.65, 1.72), fill: "#9aa5b3", part: "body" },
    { d: sideX(L, 0.2, W - 0.2, z0, z0 + 0.25), fill: "#27272a", part: "body" },
    { d: sideX(L, 0.95, W - 0.95, 0.85, 1.15), fill: "#27272a", part: "body", opacity: 0.85 },
    ...wheel(1.35, W, z0, 0.58),
    ...wheel(5.25, W, z0, 0.58),
    { d: poly([[L, 0.25, 0.95], [L + 2.2, -0.3, 0.02], [L + 2.2, 1.35, 0.02], [L, 0.75, 0.95]]), fill: "#fff6a0", part: "beams", opacity: 0.6 },
    { d: poly([[L, W - 0.75, 0.95], [L + 2.2, W - 0.5, 0.02], [L + 2.2, W + 1.15, 0.02], [L, W - 0.25, 0.95]]), fill: "#fff6a0", part: "beams", opacity: 0.6 },
    { d: sideX(L, 0.25, 0.75, 0.8, 1.15), fill: "#fffdb4", part: "lights" },
    { d: sideX(L, W - 0.75, W - 0.25, 0.8, 1.15), fill: "#fffdb4", part: "lights" },
    { d: sideY(W, 0.08, 0.3, 0.8, 1.2), fill: "#e8590c", part: "lights" },
  ];
  return frame(shapes, [{ text: "SCHOOL", x: 2.1, y: W, z: 1.62, size: 0.27, color: "#0a6cd0" }], 30);
}

export function labelTransform(l: Label) {
  const [px, py] = project(l.x, l.y, l.z);
  return `matrix(${C.toFixed(4)} ${S} 0 1 ${px.toFixed(3)} ${py.toFixed(3)})`;
}

export function viewBox(d: Drawing) {
  return `${(-d.ox).toFixed(3)} ${(-d.oy).toFixed(3)} ${(d.width / d.scale).toFixed(3)} ${(d.height / d.scale).toFixed(3)}`;
}
