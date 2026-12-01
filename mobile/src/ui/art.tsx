import { memo, useMemo, type ReactElement, type ReactNode } from "react";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, ZoomIn, type SharedValue } from "react-native-reanimated";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Pattern, Rect, Stop, Text as SvgText } from "react-native-svg";
import { Icon } from "./icon";
import { useColors, usePastel } from "./theme";

const HUES = {
  blue: ["#a8d5ff", "#4aa8ff", "#1f86ec", "#1466c2"],
  green: ["#9ef0bb", "#3fcf74", "#22a957", "#16803f"],
  coral: ["#ffc2ad", "#ff8a63", "#ec6338", "#bf4620"],
  pink: ["#ffb3e0", "#f569bf", "#d8429e", "#a52a7a"],
  yellow: ["#fff59a", "#ffd84a", "#f5b912", "#c48a00"],
  slate: ["#eef0f4", "#c3c9d4", "#9aa3b2", "#6f7a8c"],
  paper: ["#ffffff", "#fbfaf6", "#efebe2", "#cfc8b8"],
  ink: ["#5a5a66", "#3a3a44", "#26262d", "#111116"],
} as const;

type Hue = keyof typeof HUES;

const RULE = "#e4dfd3";
const SKY = "#cfe7ff";
const g = (h: Hue) => `url(#${h})`;

const GRADIENTS = Object.fromEntries(
  (Object.keys(HUES) as Hue[]).map((h) => [
    h,
    <LinearGradient key={h} id={h} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor={HUES[h][0]} />
      <Stop offset="0.55" stopColor={HUES[h][1]} />
      <Stop offset="1" stopColor={HUES[h][2]} />
    </LinearGradient>,
  ]),
) as Record<Hue, ReactElement>;

const defsCache = new Map<unknown, ReactElement | null>();

function collect(node: unknown, out: Set<Hue>) {
  if (Array.isArray(node)) return node.forEach((n) => collect(n, out));
  if (!node || typeof node !== "object" || !("props" in node)) return;
  const props = (node as ReactElement<Record<string, unknown>>).props;
  for (const [k, v] of Object.entries(props)) {
    if (k === "hue" && typeof v === "string") out.add(v as Hue);
    else if (typeof v === "string") for (const m of v.matchAll(/url\(#(\w+)\)/g)) out.add(m[1] as Hue);
    else if (k === "children") collect(v, out);
  }
}

function defsFor(key: unknown, node: unknown): ReactElement | null {
  let defs = defsCache.get(key);
  if (defs === undefined) {
    const used = new Set<Hue>();
    collect(node, used);
    const hues = [...used].filter((h) => h in GRADIENTS);
    defs = hues.length ? <Defs>{hues.map((h) => GRADIENTS[h])}</Defs> : null;
    defsCache.set(key, defs);
  }
  return defs;
}

function Solid({ hue, depth = 2.5, children }: { hue: Hue; depth?: number; children: (fill: string) => ReactNode }) {
  return (
    <>
      <G transform={`translate(0 ${depth})`}>{children(HUES[hue][3])}</G>
      {children(g(hue))}
    </>
  );
}

function Shine({ d }: { d: string }) {
  return <Path d={d} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" fill="none" />;
}

function Line({ d, c = RULE, w = 2, dash }: { d: string; c?: string; w?: number; dash?: string }) {
  return <Path d={d} stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} fill="none" />;
}

const star = (cx: number, cy: number, R: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r : R;
    return `${i ? "L" : "M"}${(cx + k * Math.cos(a)).toFixed(2)} ${(cy + k * Math.sin(a)).toFixed(2)}`;
  }).join(" ") + "Z";

const ART: Record<string, ReactElement> = {
  clipboard: (
    <>
      <Solid hue="green">{(f) => <Rect x={9} y={8} width={30} height={33} rx={6} fill={f} />}</Solid>
      <Rect x={13} y={13} width={22} height={24} rx={3} fill="#ffffff" />
      <Solid hue="slate" depth={1.5}>{(f) => <Rect x={17} y={5} width={14} height={7} rx={3.5} fill={f} />}</Solid>
      <Line d="M17 23 l3 3 l6 -6" c={HUES.green[2]} w={2.6} />
      <Line d="M17 31 h14" />
      <Shine d="M12 30 V14 a3 3 0 0 1 2 -2.8" />
    </>
  ),
  cap: (
    <>
      <Solid hue="ink">{(f) => <Path d="M13 22 v9 c0 3.5 5 6 11 6 s11 -2.5 11 -6 v-9 z" fill={f} />}</Solid>
      <Solid hue="blue" depth={2}>{(f) => <Path d="M24 9 L43 18 L24 27 L5 18 Z" fill={f} />}</Solid>
      <Line d="M24 18 L37 22 V31" c={HUES.yellow[2]} w={1.8} />
      <Circle cx={37} cy={32.5} r={2.6} fill={HUES.yellow[1]} />
      <Circle cx={24} cy={18} r={1.8} fill={HUES.blue[3]} />
      <Shine d="M11 18 L22 13" />
    </>
  ),
  calendar: (
    <>
      <Solid hue="paper">{(f) => <Rect x={7} y={10} width={34} height={31} rx={7} fill={f} />}</Solid>
      <Path d="M7 17 a7 7 0 0 1 7 -7 h20 a7 7 0 0 1 7 7 v3 h-34 z" fill={g("coral")} />
      <Solid hue="slate" depth={1}>{(f) => <><Rect x={15} y={6} width={4} height={8} rx={2} fill={f} /><Rect x={29} y={6} width={4} height={8} rx={2} fill={f} /></>}</Solid>
      {[13, 22, 31].flatMap((x) => [25, 32].map((y) => <Rect key={`${x}-${y}`} x={x} y={y} width={4.5} height={4.5} rx={1.5} fill={x === 22 && y === 25 ? HUES.blue[1] : RULE} />))}
    </>
  ),
  book: (
    <>
      <Solid hue="paper" depth={2}>{(f) => <Rect x={12} y={10} width={26} height={32} rx={3} fill={f} />}</Solid>
      <Solid hue="blue">{(f) => <Rect x={9} y={7} width={26} height={32} rx={4} fill={f} />}</Solid>
      <Rect x={13} y={14} width={13} height={5} rx={2} fill="#ffffff" opacity={0.85} />
      <Path d="M27 7 v13 l3 -2.5 l3 2.5 v-13 z" fill={HUES.yellow[1]} />
      <Shine d="M12 33 V12 a3 3 0 0 1 2 -2.6" />
    </>
  ),
  file: (
    <>
      <Solid hue="paper">{(f) => <Path d="M13 6 h16 l9 9 v24 a4 4 0 0 1 -4 4 h-21 a4 4 0 0 1 -4 -4 v-29 a4 4 0 0 1 4 -4 z" fill={f} />}</Solid>
      <Path d="M29 6 v6 a3 3 0 0 0 3 3 h6 z" fill={RULE} />
      <Line d="M14 22 h13 M14 28 h17 M14 34 h8" />
      <Solid hue="coral" depth={1.5}>{(f) => <Circle cx={31} cy={34} r={6} fill={f} />}</Solid>
      <Line d="M28.4 34 l2 2 l3.6 -4" c="#ffffff" w={1.8} />
    </>
  ),
  exam: (
    <>
      <Solid hue="paper">{(f) => <Rect x={7} y={6} width={28} height={37} rx={4} fill={f} />}</Solid>
      <Line d="M12 15 h10 M12 23 h12 M12 31 h9" />
      <Line d="M27 14 l1.6 1.6 l3 -3.2 M27 22 l1.6 1.6 l3 -3.2" c={HUES.green[2]} w={1.8} />
      <Line d="M27 29.5 l3.4 3.4 M30.4 29.5 l-3.4 3.4" c={HUES.coral[2]} w={1.8} />
      <Solid hue="coral" depth={1.5}>{(f) => <Circle cx={35} cy={36} r={8} fill={f} />}</Solid>
      <SvgText x={35} y={39.2} fontSize={9} fontWeight="700" fill="#ffffff" textAnchor="middle">A+</SvgText>
      <G transform="rotate(-38 14 37)">
        <Solid hue="yellow" depth={1}>{(f) => <Rect x={11.5} y={27} width={5} height={16} rx={1.2} fill={f} />}</Solid>
        <Path d="M11.5 43 h5 l-2.5 4.5 z" fill="#f4d9b8" />
      </G>
    </>
  ),
  wallet: (
    <>
      <Solid hue="green" depth={1.5}>{(f) => <Rect x={11} y={7} width={24} height={15} rx={2.5} fill={f} transform="rotate(-8 23 15)" />}</Solid>
      <Solid hue="coral">{(f) => <Rect x={6} y={14} width={36} height={26} rx={7} fill={f} />}</Solid>
      <Solid hue="coral" depth={1.5}>{(f) => <Rect x={28} y={22} width={14} height={10} rx={5} fill={f} />}</Solid>
      <Circle cx={34} cy={27} r={2} fill={HUES.yellow[1]} />
      <Shine d="M10 33 V21 a4 4 0 0 1 3 -3.6" />
    </>
  ),
  megaphone: (
    <>
      <Solid hue="slate" depth={1}>{(f) => <Path d="M15 30 l3 9 h5 l-2 -8 z" fill={f} />}</Solid>
      <Solid hue="slate" depth={1.5}>{(f) => <Rect x={6} y={19} width={8} height={11} rx={3} fill={f} />}</Solid>
      <Solid hue="pink">{(f) => <Path d="M12 19 L32 9 a3 3 0 0 1 4 3 v25 a3 3 0 0 1 -4 3 L12 30 z" fill={f} />}</Solid>
      <Ellipse cx={34.5} cy={24.5} rx={2.5} ry={11} fill={HUES.pink[3]} />
      <Line d="M41 16 l3 -2 M42 24.5 h3.5 M41 33 l3 2" c={HUES.yellow[2]} w={2.2} />
      <Shine d="M16 20 L29 13.5" />
    </>
  ),
  message: (
    <>
      <Solid hue="blue" depth={2}>{(f) => <Path d="M20 18 h18 a6 6 0 0 1 6 6 v8 a6 6 0 0 1 -6 6 h-2 v4 l-5 -4 h-11 a6 6 0 0 1 -6 -6 v-8 a6 6 0 0 1 6 -6 z" fill={f} />}</Solid>
      <Solid hue="pink">{(f) => <Path d="M11 7 h18 a7 7 0 0 1 7 7 v7 a7 7 0 0 1 -7 7 h-10 l-6 5 v-5 h-2 a7 7 0 0 1 -7 -7 v-7 a7 7 0 0 1 7 -7 z" fill={f} />}</Solid>
      {[14, 20, 26].map((x) => <Circle key={x} cx={x} cy={17.5} r={1.9} fill="#ffffff" />)}
      <Shine d="M7.5 15 a6 6 0 0 1 4 -5" />
    </>
  ),
  ticket: (
    <>
      <Solid hue="yellow">{(f) => <Path d="M8 12 h32 a3 3 0 0 1 3 3 v4 a5 5 0 0 0 0 10 v4 a3 3 0 0 1 -3 3 h-32 a3 3 0 0 1 -3 -3 v-4 a5 5 0 0 0 0 -10 v-4 a3 3 0 0 1 3 -3 z" fill={f} />}</Solid>
      <Line d="M32 16 v16" c={HUES.yellow[3]} w={1.6} dash="2 3" />
      <Path d={star(19, 24, 6.5, 2.8)} fill="#ffffff" />
      <Shine d="M8 19 v-3 a2 2 0 0 1 2 -2" />
    </>
  ),
  bus: (
    <>
      <Solid hue="yellow">{(f) => <Rect x={5} y={8} width={38} height={28} rx={7} fill={f} />}</Solid>
      <Rect x={9} y={13} width={9} height={9} rx={2.5} fill={SKY} />
      <Rect x={20} y={13} width={9} height={9} rx={2.5} fill={SKY} />
      <Rect x={31} y={13} width={8} height={9} rx={2.5} fill={SKY} />
      <Rect x={5} y={26} width={38} height={2.5} fill={HUES.yellow[3]} opacity={0.5} />
      <Circle cx={39} cy={31.5} r={1.8} fill="#ffffff" />
      {[14, 34].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={37} r={5} fill={HUES.ink[1]} />
          <Circle cx={x} cy={37} r={2} fill={HUES.slate[1]} />
        </G>
      ))}
      <Shine d="M8.5 20 v-5 a4 4 0 0 1 3 -3.6" />
    </>
  ),
  users: (
    <>
      <Solid hue="coral">{(f) => <><Circle cx={31} cy={14} r={6} fill={f} /><Path d="M20 37 a11 11 0 0 1 22 0 v1 a2 2 0 0 1 -2 2 h-18 a2 2 0 0 1 -2 -2 z" fill={f} /></>}</Solid>
      <Solid hue="blue">{(f) => <><Circle cx={18} cy={17} r={6.5} fill={f} /><Path d="M6 39 a12 12 0 0 1 24 0 v1 a2 2 0 0 1 -2 2 h-20 a2 2 0 0 1 -2 -2 z" fill={f} /></>}</Solid>
      <Shine d="M14 14.5 a4 4 0 0 1 2.5 -2" />
    </>
  ),
  user: (
    <>
      <Solid hue="blue">{(f) => <><Circle cx={24} cy={14} r={7} fill={f} /><Path d="M10 39 a14 14 0 0 1 28 0 v1 a2 2 0 0 1 -2 2 h-24 a2 2 0 0 1 -2 -2 z" fill={f} /></>}</Solid>
      <Line d="M20 26 L24 31 L28 26" c={HUES.blue[3]} w={1.6} />
      <Solid hue="yellow" depth={1}>{(f) => <Rect x={20} y={31} width={8} height={8} rx={1.5} fill={f} />}</Solid>
      <Shine d="M19.5 11 a5 5 0 0 1 3 -2.6" />
    </>
  ),
  door: (
    <>
      <Solid hue="paper">{(f) => <Rect x={10} y={5} width={28} height={37} rx={4} fill={f} />}</Solid>
      <Rect x={14} y={9} width={20} height={33} rx={1.5} fill={HUES.yellow[0]} />
      <Path d="M14 9 L25 11.5 V44 L14 42 Z" fill={g("coral")} />
      <Circle cx={22} cy={28} r={1.6} fill={HUES.yellow[1]} />
      <Line d="M28 20 l3 -2 M28 26 h4" c={HUES.yellow[2]} w={1.6} />
    </>
  ),
  shield: (
    <>
      <Solid hue="green">{(f) => <Path d="M24 5 L39 10 v12 c0 10 -6.5 16.5 -15 20.5 c-8.5 -4 -15 -10.5 -15 -20.5 v-12 z" fill={f} />}</Solid>
      <Line d="M17 23 l5 5 l9 -10" c="#ffffff" w={3.2} />
      <Shine d="M13 13 L22 9.6" />
    </>
  ),
  award: (
    <>
      <Solid hue="coral" depth={1}>{(f) => <><Path d="M16 24 L10 41 L16 38.5 L19 44 L24 29 z" fill={f} /><Path d="M32 24 L38 41 L32 38.5 L29 44 L24 29 z" fill={f} /></>}</Solid>
      <Solid hue="yellow">{(f) => <Circle cx={24} cy={19} r={13} fill={f} />}</Solid>
      <Circle cx={24} cy={19} r={8.5} fill="none" stroke={HUES.yellow[3]} strokeOpacity={0.45} strokeWidth={1.5} />
      <Path d={star(24, 19, 5, 2.2)} fill="#ffffff" />
      <Shine d="M14 15 a10 10 0 0 1 6 -6" />
    </>
  ),
  chart: (
    <>
      <Solid hue="blue">{(f) => <Rect x={8} y={24} width={9} height={15} rx={2.5} fill={f} />}</Solid>
      <Solid hue="green">{(f) => <Rect x={19.5} y={15} width={9} height={24} rx={2.5} fill={f} />}</Solid>
      <Solid hue="coral">{(f) => <Rect x={31} y={7} width={9} height={32} rx={2.5} fill={f} />}</Solid>
      <Solid hue="paper" depth={1.5}>{(f) => <Rect x={5} y={38} width={38} height={4} rx={2} fill={f} />}</Solid>
    </>
  ),
  trend: (
    <>
      <Solid hue="paper">{(f) => <Rect x={6} y={8} width={36} height={32} rx={7} fill={f} />}</Solid>
      <Line d="M12 32 L19 25 L25 29 L35 17" c={HUES.green[2]} w={3} />
      <Line d="M29.5 16.5 H35.5 V22.5" c={HUES.green[2]} w={3} />
      <Line d="M12 14 h8" />
    </>
  ),
  "check-circle": (
    <>
      <Solid hue="green">{(f) => <Circle cx={24} cy={23} r={17} fill={f} />}</Solid>
      <Line d="M16 23.5 l5.5 5.5 l10.5 -11" c="#ffffff" w={3.4} />
      <Shine d="M11 18 a14 14 0 0 1 8 -8" />
    </>
  ),
  grid: (
    <>
      <Solid hue="paper">{(f) => <Rect x={6} y={7} width={36} height={34} rx={7} fill={f} />}</Solid>
      {([[HUES.blue[1], RULE, HUES.pink[1]], [RULE, HUES.yellow[1], RULE], [HUES.green[1], RULE, HUES.blue[1]]] as const).flatMap((row, r) =>
        row.map((fill, col) => <Rect key={`${r}-${col}`} x={11 + col * 9} y={12 + r * 9} width={7.5} height={7} rx={2} fill={fill} />),
      )}
    </>
  ),
  route: (
    <>
      <Solid hue="paper">{(f) => <Path d="M6 13 L17 9 L31 13 L42 9 V37 L31 41 L17 37 L6 41 Z" fill={f} />}</Solid>
      <Line d="M17 9 V37 M31 13 V41" c={RULE} w={1.5} />
      <Line d="M11 34 C16 27 22 31 26 24 S32 20 35 19" c={HUES.blue[2]} w={2} dash="2.5 3" />
      <Solid hue="coral" depth={1.5}>{(f) => <Path d="M35 4 a6 6 0 0 1 6 6 c0 4.5 -6 10 -6 10 s-6 -5.5 -6 -10 a6 6 0 0 1 6 -6 z" fill={f} />}</Solid>
      <Circle cx={35} cy={10} r={2.2} fill="#ffffff" />
    </>
  ),
  leaf: (
    <>
      <Solid hue="green">{(f) => <Path d="M39 6 C21 6 9 15 9 29 c0 4 1 7 3 10 c3 -1 6 -2 9 -2 c12 0 18 -13 18 -31 z" fill={f} />}</Solid>
      <Line d="M12 39 C17 30 24 21 33 13" c={HUES.green[3]} w={1.8} />
      <Shine d="M14 24 C16 17 22 12 29 10" />
    </>
  ),
  clock: (
    <>
      <Solid hue="blue">{(f) => <Circle cx={24} cy={23} r={18} fill={f} />}</Solid>
      <Circle cx={24} cy={23} r={13.5} fill="#ffffff" />
      <Line d="M24 15 V23 L29.5 26" c={HUES.ink[1]} w={2.4} />
      <Circle cx={24} cy={23} r={1.6} fill={HUES.coral[2]} />
    </>
  ),
  settings: (
    <>
      <Solid hue="slate">
        {(f) => (
          <G>
            {[0, 45, 90, 135].map((a) => <Rect key={a} x={20.5} y={5} width={7} height={38} rx={2.5} fill={f} transform={`rotate(${a} 24 24)`} />)}
            <Circle cx={24} cy={24} r={13} fill={f} />
          </G>
        )}
      </Solid>
      <Solid hue="blue" depth={1}>{(f) => <Circle cx={24} cy={24} r={5.5} fill={f} />}</Solid>
    </>
  ),
  eye: (
    <>
      <Solid hue="paper">{(f) => <Path d="M4 24 C10 13 17 9 24 9 s14 4 20 15 c-6 11 -13 15 -20 15 s-14 -4 -20 -15 z" fill={f} />}</Solid>
      <Solid hue="blue" depth={1.5}>{(f) => <Circle cx={24} cy={24} r={9} fill={f} />}</Solid>
      <Circle cx={24} cy={24} r={4} fill={HUES.ink[2]} />
      <Circle cx={21.5} cy={21.5} r={1.8} fill="#ffffff" />
    </>
  ),
  idcard: (
    <>
      <Line d="M18 4 L22 12 M30 4 L26 12" c={HUES.blue[2]} w={2.5} />
      <Solid hue="paper">{(f) => <Rect x={8} y={11} width={32} height={30} rx={6} fill={f} />}</Solid>
      <Path d="M8 17 a6 6 0 0 1 6 -6 h20 a6 6 0 0 1 6 6 v1 h-32 z" fill={g("blue")} />
      <Rect x={21} y={12.5} width={6} height={2.5} rx={1.25} fill="#ffffff" />
      <Circle cx={17} cy={27} r={4.5} fill={HUES.coral[1]} />
      <Line d="M25 25 h9 M25 30 h6 M13 36 h22" />
    </>
  ),
  edit: (
    <>
      <Solid hue="yellow">{(f) => <Rect x={8} y={7} width={26} height={34} rx={4} fill={f} />}</Solid>
      {[13, 20, 27, 34].map((y) => <Circle key={y} cx={11.5} cy={y} r={1.5} fill={HUES.yellow[3]} />)}
      <Line d="M16 15 h12 M16 21 h9" c={HUES.yellow[3]} w={1.6} />
      <G transform="rotate(38 33 27)">
        <Solid hue="coral" depth={1}>{(f) => <Rect x={30} y={11} width={6} height={23} rx={1.5} fill={f} />}</Solid>
        <Path d="M30 34 h6 l-3 6 z" fill="#f4d9b8" />
        <Path d="M32 38 h2 l-1 2 z" fill={HUES.ink[1]} />
      </G>
    </>
  ),
  image: (
    <>
      <Solid hue="paper">{(f) => <Rect x={5} y={9} width={38} height={31} rx={7} fill={f} />}</Solid>
      <Rect x={9} y={13} width={30} height={23} rx={4} fill={SKY} />
      <Circle cx={32} cy={19.5} r={3.5} fill={HUES.yellow[1]} />
      <Path d="M9 31 L17 23 L24 30 L29 25.5 L39 32 A4 4 0 0 1 35 36 L13 36 A4 4 0 0 1 9 32 Z" fill={g("green")} />
    </>
  ),
  lock: (
    <>
      <Line d="M16 20 v-5 a8 8 0 0 1 16 0 v5" c={HUES.slate[2]} w={4} />
      <Solid hue="yellow">{(f) => <Rect x={10} y={19} width={28} height={22} rx={6} fill={f} />}</Solid>
      <Circle cx={24} cy={28} r={2.6} fill={HUES.yellow[3]} />
      <Rect x={23} y={28.5} width={2} height={6} rx={1} fill={HUES.yellow[3]} />
      <Shine d="M13.5 32 v-6 a3 3 0 0 1 2 -2.8" />
    </>
  ),
  search: (
    <>
      <Solid hue="ink" depth={1.5}>{(f) => <Rect x={29} y={27} width={7} height={17} rx={3.5} fill={f} transform="rotate(-45 32.5 35.5)" />}</Solid>
      <Solid hue="slate">{(f) => <Circle cx={21} cy={20} r={14} fill={f} />}</Solid>
      <Circle cx={21} cy={20} r={10} fill={SKY} />
      <Shine d="M14 17 a7.5 7.5 0 0 1 5 -5" />
    </>
  ),
  alert: (
    <>
      <Solid hue="coral">{(f) => <Path d="M21.4 7.5 a3 3 0 0 1 5.2 0 l16 28 a3 3 0 0 1 -2.6 4.5 h-32 a3 3 0 0 1 -2.6 -4.5 z" fill={f} />}</Solid>
      <Line d="M24 17 V28" c="#ffffff" w={3.4} />
      <Circle cx={24} cy={34} r={2.1} fill="#ffffff" />
      <Shine d="M10 33 L19 17.5" />
    </>
  ),
  kit: (
    <>
      <Line d="M18 14 v-4 a2 2 0 0 1 2 -2 h8 a2 2 0 0 1 2 2 v4" c={HUES.slate[2]} w={3} />
      <Solid hue="paper">{(f) => <Rect x={6} y={13} width={36} height={27} rx={7} fill={f} />}</Solid>
      <Rect x={20.5} y={18.5} width={7} height={17} rx={2} fill={HUES.coral[2]} />
      <Rect x={15.5} y={23.5} width={17} height={7} rx={2} fill={HUES.coral[2]} />
    </>
  ),
  sun: (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <Rect key={a} x={22.5} y={2} width={3} height={7} rx={1.5} fill={HUES.yellow[2]} transform={`rotate(${a} 24 24)`} />)}
      <Solid hue="yellow">{(f) => <Circle cx={24} cy={24} r={11.5} fill={f} />}</Solid>
      <Shine d="M17 21 a8 8 0 0 1 5 -5" />
    </>
  ),
  cloud: (
    <>
      <Solid hue="slate">{(f) => <Path d="M14 36 a8 8 0 0 1 -1 -16 a11 11 0 0 1 21 -4 a9 9 0 0 1 3 20 z" fill={f} />}</Solid>
      <Shine d="M15 22 a9 9 0 0 1 6 -6" />
      <Line d="M9 7 L39 41" c="#ffffff" w={6.5} />
      <Line d="M9 7 L39 41" c={HUES.coral[2]} w={3.2} />
    </>
  ),
  plug: (
    <>
      <Line d="M8 28 C2 28 3 42 12 42 H18" c={HUES.ink[1]} w={2.6} />
      <Solid hue="slate">{(f) => <Rect x={7} y={21} width={16} height={14} rx={4} fill={f} />}</Solid>
      <Rect x={23} y={23} width={6} height={3} rx={1.2} fill={HUES.slate[3]} />
      <Rect x={23} y={30} width={6} height={3} rx={1.2} fill={HUES.slate[3]} />
      <Solid hue="paper">{(f) => <Rect x={33} y={13} width={10} height={28} rx={4} fill={f} />}</Solid>
      <Rect x={36.5} y={22} width={3} height={3.5} rx={1} fill={HUES.slate[3]} />
      <Rect x={36.5} y={29} width={3} height={3.5} rx={1} fill={HUES.slate[3]} />
      <Line d="M28 8 l3 4 l-3 2.5 l3 4" c={HUES.yellow[2]} w={2.2} />
    </>
  ),
  siren: (
    <>
      <Line d="M24 4 v5 M9.5 10 l3.5 3.5 M38.5 10 l-3.5 3.5 M4 25 h5 M39 25 h5" c={HUES.yellow[2]} w={2.4} />
      <Solid hue="coral">{(f) => <Path d="M13.5 35 V25 a10.5 10.5 0 0 1 21 0 V35 Z" fill={f} />}</Solid>
      <Rect x={19} y={20} width={3.2} height={11} rx={1.6} fill="#ffffff" opacity={0.75} />
      <Solid hue="slate">{(f) => <Rect x={9} y={34} width={30} height={8} rx={2.5} fill={f} />}</Solid>
    </>
  ),
  camera: (
    <>
      <Solid hue="slate">{(f) => <Path d="M10 14 h6 l3 -5 h10 l3 5 h6 a4 4 0 0 1 4 4 v18 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4 v-18 a4 4 0 0 1 4 -4 z" fill={f} />}</Solid>
      <Circle cx={24} cy={26} r={8.5} fill={HUES.ink[1]} />
      <Circle cx={24} cy={26} r={5.5} fill={g("blue")} />
      <Circle cx={22} cy={24} r={1.6} fill="#ffffff" />
      <Rect x={34} y={17.5} width={4} height={2.5} rx={1.2} fill={HUES.yellow[1]} />
    </>
  ),
  math: (
    <>
      <Solid hue="blue">{(f) => <Rect x={7} y={7} width={34} height={34} rx={9} fill={f} />}</Solid>
      <Line d="M24 12 V36 M12 24 H36" c="#ffffff" w={1.2} />
      <Line d="M16.5 13.5 v6 M13.5 16.5 h6 M28 16.5 h6 M14.4 28.4 l4.2 4.2 M18.6 28.4 l-4.2 4.2 M28 30.5 h6" c="#ffffff" w={2.4} />
      <Circle cx={31} cy={27.6} r={1.2} fill="#ffffff" />
      <Circle cx={31} cy={33.4} r={1.2} fill="#ffffff" />
    </>
  ),
  nepali: (
    <>
      <Solid hue="paper" depth={2}>{(f) => <Rect x={12} y={9} width={28} height={35} rx={3} fill={f} />}</Solid>
      <Solid hue="coral">{(f) => <Rect x={8} y={6} width={28} height={35} rx={5} fill={f} />}</Solid>
      <SvgText x={22} y={30.5} fontSize={19} fontWeight="700" fill="#ffffff" textAnchor="middle">क</SvgText>
      <Shine d="M11 34 V11 a3 3 0 0 1 2 -2.6" />
    </>
  ),
  english: (
    <>
      <Solid hue="yellow">{(f) => <Rect x={22} y={6} width={19} height={19} rx={5} fill={f} />}</Solid>
      <Line d="M28 10.5 v10 h4 a2.5 2.5 0 0 0 0 -5 h-4 h3.4 a2.5 2.5 0 0 0 0 -5 z" c="#ffffff" w={2.1} />
      <Solid hue="blue">{(f) => <Rect x={7} y={18} width={24} height={24} rx={6} fill={f} />}</Solid>
      <Line d="M13.5 36.5 L19 23 L24.5 36.5 M15.6 31.6 h6.8" c="#ffffff" w={2.6} />
    </>
  ),
  globe: (
    <>
      <Line d="M9.5 21 a14.5 14.5 0 0 0 26 9.5" c={HUES.slate[2]} w={2.4} />
      <Line d="M24 34.5 V40 M15 41 H33" c={HUES.slate[3]} w={3} />
      <Solid hue="blue">{(f) => <Circle cx={23} cy={20} r={12.5} fill={f} />}</Solid>
      <Path d="M16 12.5 c3 -2 7 -1 8 2 c1 3 -3 4 -2 7 c1 2 -2 4 -4 2 c-2 -2 -5 -4 -4 -7 c0 -2 1 -3 2 -4 z" fill={g("green")} />
      <Path d="M27 22 c2 -1 5 0 5 3 c0 3 -3 5 -5 4 c-2 -1 -1 -5 0 -7 z" fill={g("green")} />
      <Shine d="M14 16 a10 10 0 0 1 5 -5" />
    </>
  ),
  palette: (
    <>
      <Solid hue="paper">{(f) => <Path d="M24 7 C35 7 42 14 42 22 C42 28 37 29 34 28 C31 27 29 29 30 32 C31 36 28 41 22 41 C13 41 6 33 6 24 C6 14 14 7 24 7 Z" fill={f} />}</Solid>
      <Circle cx={16} cy={17} r={3.2} fill={HUES.coral[1]} />
      <Circle cx={25} cy={13} r={3.2} fill={HUES.blue[1]} />
      <Circle cx={34} cy={18} r={3.2} fill={HUES.green[1]} />
      <Circle cx={13.5} cy={27} r={3.2} fill={HUES.pink[1]} />
      <Circle cx={21} cy={32} r={2.6} fill={HUES.paper[3]} />
      <Line d="M31 42 L43 30" c={HUES.ink[1]} w={2.4} />
      <Path d="M41.5 28 l3 3 l-2 2 l-3 -3 z" fill={HUES.yellow[1]} />
    </>
  ),
  heart: (
    <>
      <Solid hue="pink">{(f) => <Path d="M24 40 C14 33 7 27 7 18.5 C7 13 11 9 16 9 C19.5 9 22.4 11 24 14 C25.6 11 28.5 9 32 9 C37 9 41 13 41 18.5 C41 27 34 33 24 40 Z" fill={f} />}</Solid>
      <Shine d="M11.5 17 a5 5 0 0 1 4 -4" />
      <Path d={star(40, 7, 3.6, 1.5)} fill={HUES.yellow[1]} />
    </>
  ),
  ball: (
    <>
      <Solid hue="coral">{(f) => <Circle cx={24} cy={23} r={16.5} fill={f} />}</Solid>
      <Line d="M24 6.5 V39.5 M7.5 23 H40.5 M12.5 11 C18 16.5 18 29.5 12.5 35 M35.5 11 C30 16.5 30 29.5 35.5 35" c={HUES.coral[3]} w={1.6} />
      <Shine d="M12 17 a13 13 0 0 1 6 -7" />
    </>
  ),
  laptop: (
    <>
      <Solid hue="slate">{(f) => <Rect x={9} y={8} width={30} height={22} rx={3.5} fill={f} />}</Solid>
      <Rect x={12} y={11} width={24} height={16} rx={1.5} fill={SKY} />
      <Line d="M15 15.5 h8 M15 19.5 h12 M15 23.5 h6" c={HUES.blue[2]} w={1.8} />
      <Solid hue="slate" depth={1.5}>{(f) => <Path d="M4 33 H44 L41 39 A2 2 0 0 1 39.2 40 H8.8 A2 2 0 0 1 7 39 Z" fill={f} />}</Solid>
    </>
  ),
  music: (
    <>
      <Solid hue="pink">
        {(f) => (
          <>
            <Path d="M17 13 L38 8 V13.5 L17 18.5 Z" fill={f} />
            <Rect x={17} y={13} width={3} height={22} rx={1.5} fill={f} />
            <Rect x={35} y={8} width={3} height={22} rx={1.5} fill={f} />
            <Ellipse cx={14.5} cy={35} rx={5.5} ry={4.2} fill={f} />
            <Ellipse cx={32.5} cy={30} rx={5.5} ry={4.2} fill={f} />
          </>
        )}
      </Solid>
      <Shine d="M11.5 33.5 a3.5 3.5 0 0 1 3 -2" />
    </>
  ),
  coins: (
    <>
      {[36, 30, 24].map((y) => <Solid key={y} hue="yellow">{(f) => <Ellipse cx={19} cy={y} rx={13} ry={4.6} fill={f} />}</Solid>)}
      <Solid hue="yellow">{(f) => <Circle cx={35} cy={17} r={9} fill={f} />}</Solid>
      <Circle cx={35} cy={17} r={5.5} fill="none" stroke={HUES.yellow[3]} strokeOpacity={0.6} strokeWidth={1.5} />
    </>
  ),
  scroll: (
    <>
      <Solid hue="paper">{(f) => <Rect x={11} y={9} width={26} height={30} rx={2} fill={f} />}</Solid>
      <Line d="M16 18 h16 M16 23 h16 M16 28 h11" />
      <Solid hue="yellow" depth={1.5}>{(f) => <Rect x={7} y={5} width={34} height={7} rx={3.5} fill={f} />}</Solid>
      <Solid hue="yellow" depth={1.5}>{(f) => <Rect x={7} y={36} width={34} height={7} rx={3.5} fill={f} />}</Solid>
    </>
  ),
  atom: (
    <>
      {[0, 60, 120].map((a) => <Ellipse key={a} cx={24} cy={24} rx={17} ry={6.5} fill="none" stroke={HUES.blue[2]} strokeWidth={2.2} transform={`rotate(${a} 24 24)`} />)}
      <Solid hue="coral" depth={1.5}>{(f) => <Circle cx={24} cy={24} r={4.8} fill={f} />}</Solid>
      <Circle cx={41} cy={24} r={2} fill={HUES.yellow[2]} />
      <Circle cx={15.5} cy={9.3} r={2} fill={HUES.green[2]} />
    </>
  ),
  flask: (
    <>
      <Solid hue="paper">{(f) => <Path d="M18.5 5 h11 v4 h-1.5 v8.5 l9.5 16.5 a4 4 0 0 1 -3.5 6 h-20 a4 4 0 0 1 -3.5 -6 l9.5 -16.5 v-8.5 h-1.5 z" fill={f} />}</Solid>
      <Path d="M14.7 28 h18.6 l3.4 6 a2.6 2.6 0 0 1 -2.3 3.9 h-20.8 a2.6 2.6 0 0 1 -2.3 -3.9 z" fill={g("green")} />
      <Circle cx={21} cy={33} r={1.6} fill="#ffffff" opacity={0.8} />
      <Circle cx={27} cy={31} r={1.1} fill="#ffffff" opacity={0.8} />
      <Circle cx={29} cy={13} r={2} fill={HUES.green[0]} />
      <Circle cx={32} cy={8} r={1.4} fill={HUES.green[0]} />
    </>
  ),
  moon: (
    <>
      <Solid hue="blue">{(f) => <Path d="M20.55 10.07 A15 15 0 1 0 35.93 30.57 A13 13 0 0 1 20.55 10.07 Z" fill={f} />}</Solid>
      <Path d={star(37, 10, 3.5, 1.5)} fill={HUES.yellow[1]} />
      <Path d={star(42, 20, 2.2, 1)} fill={HUES.yellow[1]} />
    </>
  ),
};

export const hasArt = (name?: string): name is string => !!name && name in ART;

export function useWiggle() {
  const value = useSharedValue(0);
  const reduced = useReducedMotion();
  return {
    value,
    onPressIn: () => {
      if (!reduced) value.set(withSpring(1, { damping: 9, stiffness: 320 }));
    },
    onPressOut: () => value.set(withSpring(0, { damping: 7, stiffness: 180 })),
  };
}

export const Art = memo(function Art({ name, size = 40, pop, wiggle }: { name: string; size?: number; pop?: boolean; wiggle?: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const moved = useAnimatedStyle(() => {
    const w = wiggle ? wiggle.get() : 0;
    return { transform: [{ scale: 1 + w * 0.12 }, { rotate: `${w * -9}deg` }] };
  });
  const body = hasArt(name) ? (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {defsFor(name, ART[name])}
      {ART[name]}
    </Svg>
  ) : (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Icon name={name} size={Math.round(size * 0.66)} />
    </View>
  );
  if (!pop && !wiggle) return body;
  return <Animated.View entering={pop && !reduced ? ZoomIn.springify().damping(13).stiffness(170) : undefined} style={wiggle ? moved : undefined}>{body}</Animated.View>;
});

const SUBJECTS: [RegExp, string][] = [
  [/math|algebra|geometr|arith/i, "math"],
  [/physic(?!al)/i, "atom"],
  [/chem/i, "flask"],
  [/bio|environment|e\.?p\.?h|population|agri/i, "leaf"],
  [/scien/i, "flask"],
  [/nepali|नेपाली/i, "nepali"],
  [/english|literat|grammar/i, "english"],
  [/social|geograph|civic/i, "globe"],
  [/histor/i, "scroll"],
  [/draw|\bart|craft|paint/i, "palette"],
  [/moral|value|ethic|relig|life ?skill/i, "heart"],
  [/health|physical|\bp\.?e\b|sport|game|yoga/i, "ball"],
  [/computer|\bict\b|coding|program|\bit\b/i, "laptop"],
  [/music|danc/i, "music"],
  [/account|econom|business|financ|commerce/i, "coins"],
];

const NOTICES: [RegExp, string][] = [
  [/fee|payment|dues?\b|invoice|pay\b|fine\b/i, "alert"],
  [/exam|test|routine|terminal|assessment/i, "exam"],
  [/result|report card|rank|merit|award|prize/i, "award"],
  [/holiday|vacation|closed|leave|festival|dashain|tihar/i, "sun"],
  [/meeting|ptm|parent|guardian/i, "users"],
  [/trip|tour|excursion|bus|transport|route/i, "bus"],
  [/sport|game|match|tournament|athletic/i, "ball"],
  [/event|function|celebrat|program|annual|day\b/i, "ticket"],
  [/admission|enrol/i, "door"],
  [/homework|assignment|project/i, "book"],
  [/uniform|dress/i, "idcard"],
  [/health|medical|vaccin|doctor/i, "kit"],
  [/time ?table|schedule|timing/i, "clock"],
];

export const noticeArt = (title: string, emergency?: boolean) => (emergency ? "siren" : NOTICES.find(([pattern]) => pattern.test(title))?.[1] ?? "file");

export const eventArt = (kind: string, title: string) => (kind === "exam" ? "exam" : kind === "holiday" ? "sun" : NOTICES.find(([pattern]) => pattern.test(title))?.[1] ?? "ticket");

export const subjectArt = (name: string) => SUBJECTS.find(([pattern]) => pattern.test(name))?.[1] ?? "book";

type Gender = "male" | "female" | "other" | null | undefined;
type Look = { back?: ReactNode; outfit: ReactNode; front?: ReactNode; over?: ReactNode; ears?: boolean; neck?: boolean; head?: [number, number, number]; lashes?: boolean; mouth?: boolean };

const SKIN = "#f6cfae";
const SHADE = "#e6b38d";
const INK = "#2a1f1a";
const TONES = ["#2b2118", "#4a3222", "#6b4426", "#1c1c22", "#8a5a2b"] as const;
const SH = "M6 50 C6 39 14 34.5 24 34.5 C34 34.5 42 39 42 50 Z";
const SHORT = "M15 21 C14 12.5 19 10 24 10 C30 10 34 13 33 21 C31.5 16.5 28 15 24 15 C20 15 17 17 15 21 Z";
const FRINGE = "M15 20 C16 13.5 20 11 25 11 C29.5 11 32.5 14 33 20 C29 16.5 22 16 15 20 Z";
const PART = "M15 22 C13.5 12 20 9.5 25 9.5 C31 9.5 35 13 33 22 C32 17.5 30 15.5 27.5 14.5 C24 17.5 19.5 18.5 15 22 Z";
const LONG = "M13.5 23 C12 12 18 9 24 9 C31 9 36 12 34.5 23 L36 37 C32 39 16 39 12 37 Z";
const CURLS = [[16, 17, 4], [19.5, 12.5, 4.5], [25, 11, 4.8], [30.5, 13, 4.5], [33, 18, 3.6], [15, 21.5, 2.8], [33.5, 22, 2.6]] as const;

const coat = (
  <>
    <Path d={SH} fill={g("paper")} />
    <Path d="M21 34.6 L24 40 L27 34.6 Z" fill={HUES.blue[1]} />
    <Line d="M24 35.5 L19.5 47 M24 35.5 L28.5 47" c={HUES.slate[2]} w={1.2} />
  </>
);
const helmet = (
  <>
    <Circle cx={24} cy={22} r={15.5} fill={g("paper")} stroke={HUES.slate[2]} strokeWidth={1} />
    <Circle cx={24} cy={22.5} r={12} fill="#dff0ff" />
  </>
);
const suit = (patch: string) => (
  <>
    <Path d={SH} fill={g("paper")} />
    <Path d="M15 36.5 C20 34 28 34 33 36.5" stroke={HUES.slate[2]} strokeWidth={2} fill="none" />
    <Circle cx={16.5} cy={42} r={2.4} fill={patch} />
  </>
);
const glare = <Path d="M13.5 16 a11 11 0 0 1 6 -6.5" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" fill="none" />;
const glasses = (
  <>
    <Circle cx={20.4} cy={22.8} r={2.9} stroke={INK} strokeWidth={1.1} fill="none" />
    <Circle cx={27.6} cy={22.8} r={2.9} stroke={INK} strokeWidth={1.1} fill="none" />
    <Path d="M23.3 22.8 h1.4" stroke={INK} strokeWidth={1.1} />
  </>
);
const earrings = (
  <>
    <Circle cx={14.8} cy={27} r={1.3} fill={HUES.yellow[1]} />
    <Circle cx={33.2} cy={27} r={1.3} fill={HUES.yellow[1]} />
  </>
);
const phones = (cup: string) => (
  <>
    <Path d="M13 22 C13 9.5 35 9.5 35 22" stroke={HUES.ink[1]} strokeWidth={2.6} fill="none" />
    <Rect x={10.5} y={18.5} width={5} height={9.5} rx={2.5} fill={cup} />
    <Rect x={32.5} y={18.5} width={5} height={9.5} rx={2.5} fill={cup} />
  </>
);
const hat = (
  <>
    <Ellipse cx={24} cy={14} rx={15} ry={3.2} fill="#b98d4f" />
    <Path d="M15.5 14 C15.5 8 19 6 24 6 C29 6 32.5 8 32.5 14 Z" fill="#d1a868" />
    <Rect x={15.6} y={11.2} width={16.8} height={2.4} fill="#7a5a2e" />
  </>
);
const aviator = (
  <>
    <Path d="M14 22 C13.5 12 18.5 8 24 8 C29.5 8 34.5 12 34 22 L33 28 C31.5 28 31 25 31 21.5 L17 21.5 C17 25 16.5 28 15 28 Z" fill="#8b5a33" />
    <Rect x={14} y={13.6} width={20} height={2} fill="#5a3a1f" />
    <Circle cx={20} cy={14.6} r={3.2} fill="#dff0ff" stroke="#5a3a1f" strokeWidth={1.4} />
    <Circle cx={28} cy={14.6} r={3.2} fill="#dff0ff" stroke="#5a3a1f" strokeWidth={1.4} />
  </>
);
const scarf = (color: string) => (
  <>
    <Path d="M17 34 C20 37 28 37 31 34 L31 37.5 C28 40.5 20 40.5 17 37.5 Z" fill={color} />
    <Path d="M28 37 l4 7 l3 -1.2 l-3 -6.8 z" fill={color} />
  </>
);
const collar = <Line d="M20 34.8 L24 38.6 L28 34.8" c="#ffffff" w={1.6} />;

const MALE: ((hair: string) => Look)[] = [
  () => ({
    back: [[14, 17, 4.5], [13.5, 23, 3.5], [34, 17, 4.5], [34.5, 23, 3.5], [19, 12, 4], [24, 10.5, 4.2], [29, 12, 4]].map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#eceef3" />),
    outfit: coat,
    over: (
      <>
        <Line d="M18 18.8 q2.5 -1.6 5 0 M25 18.8 q2.5 -1.6 5 0" c="#eceef3" w={1.8} />
        <Path d="M18.5 27.2 C20 25 23 25.2 24 26.4 C25 25.2 28 25 29.5 27.2 C27.5 27.7 25.5 27.6 24 27 C22.5 27.6 20.5 27.7 18.5 27.2 Z" fill="#eceef3" stroke={HUES.slate[2]} strokeWidth={0.6} />
      </>
    ),
    mouth: false,
  }),
  (hair) => ({ back: helmet, outfit: suit(HUES.blue[1]), front: <Path d="M16.5 19 C16.5 14 20 12.5 24 12.5 C28 12.5 31.5 14 31.5 19 C29.5 16.8 27 16.2 24 16.2 C21 16.2 18.5 16.8 16.5 19 Z" fill={hair} />, over: glare, ears: false, neck: false, head: [8, 8.8, 23] }),
  (hair) => ({
    outfit: (
      <>
        <Path d={SH} fill={g("blue")} />
        <Line d="M9 41.5 H39 M7.6 46 H40.4" c="#ffffff" w={1.6} />
      </>
    ),
    front: (
      <>
        <Path d={SHORT} fill={hair} />
        <Path d="M13 15 C13 9 20 7 26 7.5 C33 8 37 11 35 14.5 C30 13 19 13 13 15 Z" fill={HUES.coral[2]} />
        <Circle cx={27} cy={7} r={1.4} fill={HUES.coral[3]} />
      </>
    ),
    over: <Line d="M19 26.4 q2.5 -1.8 5 -0.4 q2.5 -1.4 5 0.4 M19 26.4 q-1.5 0 -1.6 -1.6 M29 26.4 q1.5 0 1.6 -1.6" c={INK} w={1.2} />,
    mouth: false,
  }),
  (hair) => ({
    outfit: (
      <>
        <Path d={SH} fill="#c8a46a" />
        <Line d="M20 34.8 L24 38.6 L28 34.8 M12 43 h6 M30 43 h6" c="#8a6a38" w={1.4} />
      </>
    ),
    front: (
      <>
        <Path d="M15.5 24 C16 31 20 33.5 24 33.5 C28 33.5 32 31 32.5 24 C30 28 27 29.6 24 29.6 C21 29.6 18 28 15.5 24 Z" fill={hair} />
        {hat}
      </>
    ),
  }),
  (hair) => ({
    outfit: <Path d={SH} fill={g("pink")} />,
    front: (
      <>
        <Path d="M15 20 C14 11 19 7 26 7 C31 7 34 10 33 14 C31 12 28 12 26 13 C22 14.5 18 16 15 20 Z" fill={hair} />
        {phones(HUES.coral[2])}
      </>
    ),
    ears: false,
  }),
  (hair) => ({
    outfit: (
      <>
        <Path d={SH} fill={g("green")} />
        {collar}
      </>
    ),
    front: (
      <>
        <Path d={SHORT} fill={hair} />
        <Rect x={14.6} y={14.6} width={18.8} height={3.4} rx={1.7} fill={g("coral")} />
      </>
    ),
  }),
  (hair) => ({
    outfit: (
      <>
        <Path d={SH} fill={g("slate")} />
        <Path d="M20.5 34.6 L24 40.5 L27.5 34.6 Z" fill="#ffffff" />
        <Path d="M20 36.6 L23.6 38.1 L20 39.6 Z M28 36.6 L24.4 38.1 L28 39.6 Z" fill={HUES.coral[2]} />
        <Circle cx={24} cy={38.1} r={1} fill={HUES.coral[3]} />
      </>
    ),
    front: <Path d={PART} fill={hair} />,
    over: glasses,
  }),
  () => ({
    outfit: (
      <>
        <Path d={SH} fill="#8b5a33" />
        {scarf("#ffffff")}
      </>
    ),
    front: aviator,
    ears: false,
  }),
];

const FEMALE: ((hair: string) => Look)[] = [
  (hair) => ({
    outfit: coat,
    front: (
      <>
        <Path d={SHORT} fill={hair} />
        <Circle cx={24} cy={8} r={4.8} fill={hair} />
        <Path d="M14.8 15.6 C18 13.9 30 13.9 33.2 15.6" stroke={HUES.slate[2]} strokeWidth={1.6} fill="none" />
        <Rect x={17.4} y={12} width={5.6} height={4.2} rx={2} fill="#dff0ff" stroke={HUES.slate[2]} strokeWidth={1} />
        <Rect x={25} y={12} width={5.6} height={4.2} rx={2} fill="#dff0ff" stroke={HUES.slate[2]} strokeWidth={1} />
      </>
    ),
    lashes: true,
  }),
  (hair) => ({
    back: helmet,
    outfit: suit(HUES.pink[1]),
    front: (
      <>
        <Path d="M16 24 C15 15 19 12.5 24 12.5 C29 12.5 33 15 32 24 C31 19 29 17 24 17 C19 17 17 19 16 24 Z" fill={hair} />
        <Path d="M16 21 C15.5 26 16 29 17 31 M32 21 C32.5 26 32 29 31 31" stroke={hair} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </>
    ),
    over: glare,
    ears: false,
    neck: false,
    head: [8, 8.8, 23],
    lashes: true,
  }),
  (hair) => ({
    back: <Path d={LONG} fill={hair} />,
    outfit: (
      <>
        <Path d={SH} fill={g("yellow")} />
        <Circle cx={14} cy={42} r={1.4} fill={HUES.coral[1]} />
        <Circle cx={33} cy={44} r={1.4} fill={HUES.blue[1]} />
        <Circle cx={30} cy={40.5} r={1.1} fill={HUES.green[1]} />
      </>
    ),
    front: (
      <>
        <Path d={FRINGE} fill={hair} />
        {[[0, -2.6], [2.5, -0.8], [1.6, 2.1], [-1.6, 2.1], [-2.5, -0.8]].map(([dx, dy]) => <Circle key={`${dx}`} cx={32 + dx} cy={13 + dy} r={1.9} fill={HUES.pink[1]} />)}
        <Circle cx={32} cy={13} r={1.3} fill={HUES.yellow[1]} />
      </>
    ),
    over: earrings,
    lashes: true,
  }),
  (hair) => ({
    back: <Path d={LONG} fill={hair} />,
    outfit: (
      <>
        <Path d={SH} fill="#8b5a33" />
        {scarf(HUES.pink[1])}
      </>
    ),
    front: aviator,
    over: earrings,
    ears: false,
    lashes: true,
  }),
  (hair) => ({
    outfit: <Path d={SH} fill={g("blue")} />,
    front: (
      <>
        {CURLS.map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={hair} />)}
        {phones(HUES.yellow[1])}
      </>
    ),
    ears: false,
    lashes: true,
  }),
  (hair) => ({
    back: <Path d="M29 10 C37 7 41 14 37.5 23 C36.5 18 34.5 14.5 29.5 13.5 Z" fill={hair} />,
    outfit: (
      <>
        <Path d={SH} fill={g("coral")} />
        {collar}
      </>
    ),
    front: (
      <>
        <Path d={SHORT} fill={hair} />
        <Rect x={14.6} y={14.6} width={18.8} height={3.4} rx={1.7} fill={g("yellow")} />
      </>
    ),
    lashes: true,
  }),
  (hair) => ({
    back: (
      <>
        <Path d="M14.5 19 C12 26 13 32 15 37 M33.5 19 C36 26 35 32 33 37" stroke={hair} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <Circle cx={15} cy={38} r={1.8} fill={HUES.coral[1]} />
        <Circle cx={33} cy={38} r={1.8} fill={HUES.coral[1]} />
      </>
    ),
    outfit: (
      <>
        <Path d={SH} fill={g("green")} />
        {collar}
      </>
    ),
    front: <Path d={FRINGE} fill={hair} />,
    over: glasses,
    lashes: true,
  }),
  (hair) => ({
    outfit: (
      <>
        <Path d={SH} fill="#c8a46a" />
        <Line d="M20 34.8 L24 38.6 L28 34.8" c="#8a6a38" w={1.4} />
      </>
    ),
    front: (
      <>
        <Path d="M31.5 21 C34.5 27 34 33 30.5 40" stroke={hair} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        {hat}
      </>
    ),
    over: earrings,
    lashes: true,
  }),
];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const Face = memo(function Face({ name, size, gender }: { name: string; size: number; gender?: Gender }) {
  const pastel = usePastel();
  const h = hash(name.trim().toLowerCase() || "campus");
  const set = gender === "male" ? MALE : gender === "female" ? FEMALE : [...MALE, ...FEMALE];
  const look = set[h % set.length](TONES[(h >>> 5) % TONES.length]);
  const [rx, ry, cy] = look.head ?? [9.5, 10, 22];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {defsFor(`${gender}:${h}`, [look.back, look.outfit, look.front, look.over])}
      <Circle cx={24} cy={24} r={24} fill={pastel(h >>> 9)} />
      {look.back}
      {look.outfit}
      {look.neck !== false ? <Path d="M20.5 28 h7 v7 c0 2 -7 2 -7 0 z" fill={SHADE} /> : null}
      {look.ears !== false ? (
        <>
          <Circle cx={14.6} cy={23} r={2} fill={SHADE} />
          <Circle cx={33.4} cy={23} r={2} fill={SHADE} />
        </>
      ) : null}
      <Ellipse cx={24} cy={cy} rx={rx} ry={ry} fill={SKIN} />
      {look.front}
      <Ellipse cx={20.4} cy={22.8} rx={1.05} ry={1.35} fill={INK} />
      <Ellipse cx={27.6} cy={22.8} rx={1.05} ry={1.35} fill={INK} />
      <Circle cx={20.8} cy={22.3} r={0.35} fill="#ffffff" />
      <Circle cx={28} cy={22.3} r={0.35} fill="#ffffff" />
      {look.lashes ? <Path d="M18.9 21.7 l-1 -0.9 M29.1 21.7 l1 -0.9" stroke={INK} strokeWidth={0.8} strokeLinecap="round" /> : null}
      {look.mouth !== false ? <Path d="M21.6 27 q2.4 2 4.8 0" stroke={INK} strokeWidth={1.2} strokeLinecap="round" fill="none" /> : null}
      <Circle cx={18.4} cy={25.6} r={1.7} fill="#ff7a7a" opacity={0.28} />
      <Circle cx={29.6} cy={25.6} r={1.7} fill="#ff7a7a" opacity={0.28} />
      {look.over}
    </Svg>
  );
});

type Corner = "tl" | "tr" | "bl" | "br";

export const Halftone = memo(function Halftone({ color, width = 180, height = 140, from = "tr", step = 9, max = 2.4, opacity = 0.5 }: { color: string; width?: number; height?: number; from?: Corner; step?: number; max?: number; opacity?: number }) {
  const d = useMemo(() => {
    const ox = from[1] === "r" ? width : 0;
    const oy = from[0] === "b" ? height : 0;
    const reach = Math.max(width, height);
    let out = "";
    for (let row = 0, y = step / 2; y < height; row++, y += step) {
      for (let x = step / 2 + (row % 2 ? step / 2 : 0); x < width; x += step) {
        const t = Math.max(0, 1 - Math.hypot(x - ox, y - oy) / reach);
        const r = max * t ** 1.5;
        if (r > 0.3) out += `M${(x - r).toFixed(2)} ${y}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`;
      }
    }
    return out;
  }, [from, width, height, step, max]);
  const pos: ViewStyle = { position: "absolute", width, height, opacity, [from[0] === "t" ? "top" : "bottom"]: 0, [from[1] === "l" ? "left" : "right"]: 0 };
  return (
    <View pointerEvents="none" style={pos} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        <Path d={d} fill={color} />
      </Svg>
    </View>
  );
});

export function Spot({ name, size = 76 }: { name: string; size?: number }) {
  const c = useColors();
  const k = { stroke: c.borderIntense, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  return (
    <View style={{ width: 168, height: size + 28, alignItems: "center", justifyContent: "flex-end" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 168 ${size + 28}`}>
        <Path d={`M22 ${size + 20} C62 ${size + 15} 106 ${size + 24} 146 ${size + 19}`} {...k} />
        <Path d={`M58 ${size + 26} h12 M98 ${size + 26} h18`} {...k} strokeDasharray="1 5" />
        <Path d="M26 22 l7 7 M33 22 l-7 7" {...k} />
        <Circle cx={142} cy={20} r={5} {...k} />
        <Path d={`M132 ${size - 8} q4 -6 8 0 t8 0`} {...k} />
        <Path d={`M18 ${size - 14} h8 M22 ${size - 18} v8`} {...k} stroke={c.brand} />
      </Svg>
      <View style={{ marginBottom: 14 }}>
        <Art name={name} size={size} pop />
      </View>
    </View>
  );
}

export const Wallpaper = memo(function Wallpaper({ opacity = 0.03 }: { opacity?: number }) {
  const c = useColors();
  const k = { stroke: c.textPrimary, strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="wall" patternUnits="userSpaceOnUse" x={0} y={0} width={280} height={280}>
            <Path d="M30 66 L62 34 L72 44 L40 76 Z M30 66 L24 82 L40 76 M62 34 L67 29 L77 39 L72 44" {...k} />
            <Path d="M160 60 q16 -9 32 0 v30 q-16 -9 -32 0 z M192 60 q16 -9 32 0 v30 q-16 -9 -32 0 z" {...k} />
            <Path d="M40 160 h56 a8 8 0 0 1 8 8 v20 h-72 v-20 a8 8 0 0 1 8 -8 z M32 174 h72 M56 160 v14 M78 160 v14" {...k} />
            <Circle cx={50} cy={194} r={7} {...k} />
            <Circle cx={86} cy={194} r={7} {...k} />
            <Path d="M214 176 c-14 -9 -28 2 -23 19 c3 12 12 19 23 14 c11 5 20 -2 23 -14 c5 -17 -9 -28 -23 -19 z M214 176 q2 -9 9 -12" {...k} />
            <Path d={star(140, 244, 11, 5)} {...k} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#wall)" />
      </Svg>
    </View>
  );
});

export function Canvas({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: c.bgCanvas }}>
      <Wallpaper />
      {children}
    </View>
  );
}
