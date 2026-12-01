import Svg, { Circle, Path } from "react-native-svg";
import { useColors } from "~/ui";

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

function useInk() {
  const c = useColors();
  return { soft: c.borderIntense, mid: c.textTertiary, brand: c.brand };
}

export function Scatter({ width = 320, height = 150 }: { width?: number; height?: number }) {
  const k = useInk();
  return (
    <Svg width={width} height={height} viewBox="0 0 320 150" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M30 22 L52 50" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M6 66 L40 63" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M92 56 L116 50 M104 36 L98 74" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M150 52 C140 44 168 38 172 52 C176 66 150 70 150 52 Z" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M138 108 L160 100 L152 122 Z" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M186 112 C188 90 192 78 200 72 C204 84 206 96 210 108 M212 106 C226 60 250 40 262 38" stroke={k.brand} strokeWidth={5} {...line} />
      <Path d="M236 82 L274 100 M262 74 L246 112 M276 78 L240 104" stroke={k.mid} strokeWidth={4} {...line} />
      <Path d="M290 22 C316 18 322 44 304 52 C286 58 272 38 290 22 Z" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M296 104 L308 104 L308 124" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M18 108 C-2 126 20 148 52 140 C76 132 80 106 60 94 C44 86 28 96 18 108 Z" stroke={k.soft} strokeWidth={4} {...line} />
    </Svg>
  );
}

export function Arrows({ width = 200, height = 110 }: { width?: number; height?: number }) {
  const k = useInk();
  return (
    <Svg width={width} height={height} viewBox="0 0 200 110" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M52 6 C46 30 50 56 58 94 M40 70 C46 80 52 90 58 96 C66 88 72 80 76 70" stroke={k.brand} strokeWidth={6} {...line} />
      <Path d="M158 8 C140 30 124 54 106 90 M104 62 C104 72 104 82 106 92 C118 90 128 88 138 84" stroke={k.brand} strokeWidth={6} {...line} />
    </Svg>
  );
}

export function BusDoodle({ size = 240 }: { size?: number }) {
  const k = useInk();
  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 240 180" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M30 130 C28 90 30 70 38 56 C42 48 50 46 60 46 L180 46 C196 46 206 54 210 70 L216 104 C218 116 216 128 210 132 L34 134" stroke={k.mid} strokeWidth={5} {...line} />
      <Path d="M44 66 L190 66 M44 94 L206 94" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M64 66 L62 94 M104 66 L103 94 M146 66 L146 94 M186 66 L188 94" stroke={k.soft} strokeWidth={4} {...line} />
      <Circle cx={72} cy={138} r={17} stroke={k.mid} strokeWidth={5} fill="none" />
      <Circle cx={72} cy={138} r={5} stroke={k.soft} strokeWidth={4} fill="none" />
      <Circle cx={170} cy={138} r={17} stroke={k.mid} strokeWidth={5} fill="none" />
      <Circle cx={170} cy={138} r={5} stroke={k.soft} strokeWidth={4} fill="none" />
      <Path d="M8 150 C40 146 70 154 100 150 M130 154 C160 150 190 156 232 150" stroke={k.brand} strokeWidth={5} {...line} />
      <Path d="M26 26 L34 18 M44 14 L46 4 M12 40 L2 38" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M202 22 C214 16 224 26 216 34 C210 40 198 32 202 22 Z" stroke={k.soft} strokeWidth={4} {...line} />
    </Svg>
  );
}

export function BookDoodle({ size = 240 }: { size?: number }) {
  const k = useInk();
  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 240 180" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M120 60 C96 44 62 42 28 50 L28 142 C62 134 96 136 120 152 C144 136 178 134 212 142 L212 50 C178 42 144 44 120 60 Z" stroke={k.mid} strokeWidth={5} {...line} />
      <Path d="M120 60 L120 152" stroke={k.mid} strokeWidth={5} {...line} />
      <Path d="M46 72 C66 70 84 72 102 80 M46 92 C66 90 84 92 102 100 M46 112 C62 110 76 112 90 118" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M138 80 C156 72 174 70 194 72 M138 100 C156 92 174 90 194 92" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M150 112 L162 124 L186 98" stroke={k.brand} strokeWidth={6} {...line} />
      <Path d="M120 22 L120 38 M92 28 L100 40 M148 28 L140 40" stroke={k.soft} strokeWidth={4} {...line} />
      <Circle cx={28} cy={24} r={11} stroke={k.soft} strokeWidth={4} fill="none" />
      <Path d="M206 20 L226 36 M226 20 L206 36" stroke={k.soft} strokeWidth={4} {...line} />
    </Svg>
  );
}

export function CheckDoodle({ size = 240 }: { size?: number }) {
  const k = useInk();
  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 240 180" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M120 26 C70 22 34 52 34 96 C34 138 72 162 122 158 C170 154 206 126 204 84 C202 48 168 28 120 26 Z" stroke={k.mid} strokeWidth={5} {...line} />
      <Path d="M80 94 C92 102 102 114 110 124 C128 96 150 72 176 56" stroke={k.brand} strokeWidth={8} {...line} />
      <Path d="M16 40 L26 52 M10 70 L24 70" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M206 20 L214 4 M222 34 L238 30 M222 56 L236 64" stroke={k.soft} strokeWidth={4} {...line} />
      <Path d="M30 150 C40 140 50 160 60 150 C70 140 80 160 90 150" stroke={k.soft} strokeWidth={4} {...line} />
      <Circle cx={216} cy={140} r={10} stroke={k.soft} strokeWidth={4} fill="none" />
    </Svg>
  );
}
