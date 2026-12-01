"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/campus";
import { KATHMANDU, TILE, centered, fit, unproject, viewport, zoomed, type Point, type View } from "@campus/core/map";

export type MapStop = Point & { name?: string };
export type MapBus = Point & { id: string; label: string };

type Props = {
  stops?: MapStop[];
  buses?: MapBus[];
  draft?: Point | null;
  onPick?: (lat: number, lng: number) => void;
  height?: number;
  className?: string;
};

export function OsmMap({ stops = [], buses = [], draft, onPick, height = 360, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: height });
  const [view, setView] = useState<View>(centered(KATHMANDU, 12));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fitKey = stops.map((s) => `${s.lat},${s.lng}`).join("|") + buses.map((b) => b.id).join("|");
  const points = useRef<Point[]>([]);
  points.current = [...stops, ...buses];

  useEffect(() => {
    if (size.w) setView(fit(points.current, size.w, size.h));
  }, [fitKey, size.w, size.h]);

  function zoom(delta: number) {
    setView((v) => zoomed(v, delta));
  }

  const { left, top, tiles, screen } = viewport(view, size.w, size.h);
  const line = stops.map((s) => screen(s)).map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div
      ref={box}
      className={`relative w-full touch-none select-none overflow-hidden rounded-xl border border-line bg-bg-secondary ${onPick ? "cursor-crosshair" : "cursor-grab"} ${className}`}
      style={{ height }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
        if (d.moved) setView((v) => ({ ...v, cx: d.cx - dx, cy: d.cy - dy }));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved || !onPick) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const p = unproject(left + e.clientX - rect.left, top + e.clientY - rect.top, view.z);
        onPick(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
      }}
    >
      {tiles.map((t) => (
        <img key={t.key} src={t.src} alt="" width={TILE} height={TILE} draggable={false} className="pointer-events-none absolute max-w-none" style={{ left: t.x, top: t.y }} />
      ))}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {stops.length > 1 && <polyline points={line} fill="none" className="stroke-brand" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeOpacity={0.85} />}
        {stops.map((s, i) => {
          const p = screen(s);
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <circle r={12} className="fill-brand stroke-white" strokeWidth={2} />
              <text textAnchor="middle" dy="0.35em" fontSize={11} fontWeight={600} className="fill-white">{i + 1}</text>
            </g>
          );
        })}
        {draft && (
          <g transform={`translate(${screen(draft).x} ${screen(draft).y})`}>
            <circle r={12} fill="none" className="stroke-ink" strokeWidth={2} strokeDasharray="4 3" />
            <circle r={3} className="fill-ink" />
          </g>
        )}
        {buses.map((b) => {
          const p = screen(b);
          return (
            <g key={b.id} transform={`translate(${p.x} ${p.y})`}>
              <circle r={16} className="fill-ink stroke-white" strokeWidth={3} />
              <text textAnchor="middle" dy="0.35em" fontSize={11} fontWeight={700} className="fill-white">{b.label.slice(0, 4)}</text>
            </g>
          );
        })}
      </svg>
      <div className="absolute top-3 right-3 flex flex-col gap-2" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
        <IconButton icon="plus" label="Zoom in" size="sm" variant="filled" onClick={() => zoom(1)} />
        <IconButton icon="minus" label="Zoom out" size="sm" variant="filled" onClick={() => zoom(-1)} />
      </div>
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        className="body3 absolute right-0 bottom-0 rounded-tl-md bg-bg/80 px-2 py-0.5 text-ink-2"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
