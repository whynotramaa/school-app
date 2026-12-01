import Link from "next/link";
import { EmptyState, Icon, StatTile, type StatTileProps } from "@/campus";
import { BS_MONTHS } from "@campus/core/bs";
import { formatCompactPaisa, formatPaisa } from "@campus/core/money";

export function LinkTile({ href, ...props }: StatTileProps & { href: string }) {
  return (
    <Link href={href} className="press hoverable flex rounded-2xl *:flex-1">
      <StatTile {...props} />
    </Link>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <div className="mb-12 grid grid-cols-1 gap-6 min-[480px]:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function Panel({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="cp-card flex h-full flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="title3">{title}</h2>
        {href && (
          <Link href={href} className="label2 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
            {linkLabel ?? "Open"}
            <Icon name="arrow-right" size={16} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function Bars({ rows }: { rows: { label: string; n: number; href?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const body = (
          <>
            <span className="body3 w-32 shrink-0 text-ink-2">{r.label}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-bg-secondary" aria-hidden>
              <span className="block h-full rounded-full bg-brand" style={{ width: `${(r.n / max) * 100}%` }} />
            </span>
            <span className="label2 cp-num w-10 shrink-0 text-right">{r.n}</span>
          </>
        );
        return (
          <li key={r.label}>
            {r.href ? <Link href={r.href} className="flex items-center gap-4">{body}</Link> : <div className="flex items-center gap-4">{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}

const W = 720;
const H = 280;
const LEFT = 96;
const TOP = 16;
const BASE = H - 32;

function niceMax(v: number) {
  const exp = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * exp >= v / 4) ?? 10;
  return step * exp * 4;
}

export function TrendChart({ data }: { data: { year: number; month: number; total: number }[] }) {
  const peak = Math.max(...data.map((d) => d.total));
  if (peak === 0) return <EmptyState module="fees" title="No collections yet" body="Payments you record appear here month by month." />;
  const top = niceMax(peak);
  const ticks = [0, 1, 2, 3, 4].map((i) => (top / 4) * i);
  const area = W - LEFT;
  const slot = area / data.length;
  const bar = slot - 14;
  const y = (v: number) => BASE - (v / top) * (BASE - TOP);
  const last = data[data.length - 1];
  const label = `Collections for the last ${data.length} months in Bikram Sambat`;
  return (
    <figure className="m-0 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="label2 text-ink-3">{BS_MONTHS[last.month - 1]} {last.year}</span>
        <span className="moment2 cp-num">{formatCompactPaisa(last.total)}</span>
      </div>
      <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
        <defs>
          <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--brand)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--brand)" stopOpacity="0.28" />
          </linearGradient>
          <pattern id="trend-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--bg)" strokeWidth="2" strokeOpacity="0.22" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth="1" strokeDasharray={t === 0 ? undefined : "3 5"} />
            <text x={LEFT - 12} y={y(t) + 4} textAnchor="end" className="fill-ink-3" fontSize="13">{t === 0 ? "0" : formatCompactPaisa(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = Math.max(d.total > 0 ? 3 : 0, BASE - y(d.total));
          const x = LEFT + i * slot + 7;
          const now = i === data.length - 1;
          return (
            <g key={`${d.year}-${d.month}`} opacity={now ? 1 : 0.8}>
              <rect x={x} y={BASE - h} width={bar} height={h} rx="6" fill="url(#trend-fill)" />
              <rect x={x} y={BASE - h} width={bar} height={h} rx="6" fill="url(#trend-hatch)" pointerEvents="none" />
              <text x={x + bar / 2} y={H - 8} textAnchor="middle" className={now ? "fill-ink" : "fill-ink-3"} fontSize="13" fontWeight={now ? 600 : 400}>{BS_MONTHS[d.month - 1].slice(0, 3)}</text>
            </g>
          );
        })}
      </svg>
      {data.map((d, i) => {
        const h = Math.max(d.total > 0 ? 3 : 0, BASE - y(d.total));
        const align = i === 0 ? "left-0" : i === data.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2";
        return (
          <div key={`${d.year}-${d.month}`} aria-hidden className="group absolute top-0" style={{ left: `${((LEFT + i * slot) / W) * 100}%`, width: `${(slot / W) * 100}%`, height: `${(BASE / H) * 100}%` }}>
            <div className="absolute inset-x-1 bottom-0 rounded-lg bg-ink/5 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
            <div className={`pointer-events-none absolute z-10 flex flex-col gap-1 whitespace-nowrap rounded-[10px] bg-[var(--ink-fill)] px-3 py-2 text-[var(--on-ink)] opacity-0 shadow-[var(--shadow-pop)] transition-opacity duration-150 group-hover:opacity-100 ${align}`} style={{ bottom: `calc(${(h / BASE) * 100}% + 8px)` }}>
              <span className="label3 opacity-70">{BS_MONTHS[d.month - 1]} {d.year}</span>
              <span className="label1 cp-num">{formatPaisa(d.total)}</span>
            </div>
          </div>
        );
      })}
      </div>
      <figcaption className="sr-only">
        <ul>
          {data.map((d) => (
            <li key={`${d.year}-${d.month}`}>{`${BS_MONTHS[d.month - 1]} ${d.year}: ${formatPaisa(d.total)}`}</li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
