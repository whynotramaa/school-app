export type Point = { lat: number; lng: number };
export type View = { z: number; cx: number; cy: number };

export const TILE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 18;
export const PAD = 48;
export const KATHMANDU: Point = { lat: 27.7172, lng: 85.324 };

export const worldSize = (z: number) => TILE * 2 ** z;

export function project(p: Point, z: number) {
  const size = worldSize(z);
  const sin = Math.sin((p.lat * Math.PI) / 180);
  return { x: ((p.lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

export function unproject(x: number, y: number, z: number): Point {
  const size = worldSize(z);
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

export const centered = (p: Point, z: number): View => {
  const { x, y } = project(p, z);
  return { z, cx: x, cy: y };
};

export function fit(points: Point[], w: number, h: number): View {
  if (!points.length) return centered(KATHMANDU, 12);
  for (let z = 16; z >= MIN_ZOOM; z--) {
    const px = points.map((p) => project(p, z));
    const xs = px.map((p) => p.x);
    const ys = px.map((p) => p.y);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    if (z === MIN_ZOOM || (spanX <= w - PAD * 2 && spanY <= h - PAD * 2)) {
      return { z, cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 };
    }
  }
  return centered(KATHMANDU, 12);
}


export const zoomed = (v: View, delta: number) => centered(unproject(v.cx, v.cy, v.z), Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.z + delta)));

export function viewport(view: View, w: number, h: number) {
  const left = view.cx - w / 2;
  const top = view.cy - h / 2;
  const n = 2 ** view.z;
  const tiles: { key: string; src: string; x: number; y: number }[] = [];
  for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + h) / TILE); ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + w) / TILE); tx++) {
      tiles.push({ key: `${view.z}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${view.z}/${((tx % n) + n) % n}/${ty}.png`, x: tx * TILE - left, y: ty * TILE - top });
    }
  }
  const screen = (p: Point) => {
    const px = project(p, view.z);
    return { x: px.x - left, y: px.y - top };
  };
  return { left, top, tiles, screen };
}
