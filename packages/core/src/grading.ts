export type Band = { min: number; letter: string; gpa: number; remark: string };
export type Scale = { bands: Band[]; failBelow: number };

export type SubjectInput = {
  theory: number | null;
  practical: number | null;
  absent: boolean;
  theoryFull: number;
  practicalFull: number;
  creditHours: number | null;
};

export type SubjectResult = {
  theory: number | null;
  practical: number | null;
  theoryFull: number;
  practicalFull: number;
  total: number | null;
  full: number;
  percent: number | null;
  letter: string;
  gpa: number | null;
  remark: string;
  ng: boolean;
  absent: boolean;
  complete: boolean;
  creditHours: number | null;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;

const byMinDesc = (bands: Band[]) => [...bands].sort((a, b) => b.min - a.min);

export function bandFor(scale: Scale, percent: number) {
  return byMinDesc(scale.bands).find((b) => percent >= b.min) ?? null;
}

export function gradeSubject(scale: Scale, input: SubjectInput): SubjectResult {
  const { theory, practical, absent, theoryFull, practicalFull, creditHours } = input;
  const full = theoryFull + practicalFull;
  const base = { theory, practical, theoryFull, practicalFull, full, absent, creditHours };
  if (absent) return { ...base, total: null, percent: null, letter: "NG", gpa: 0, remark: "Absent", ng: true, complete: true };
  const missing = (theoryFull > 0 && theory == null) || (practicalFull > 0 && practical == null);
  if (missing) return { ...base, total: null, percent: null, letter: "", gpa: null, remark: "", ng: false, complete: false };

  const total = (theory ?? 0) + (practical ?? 0);
  const percent = full > 0 ? (total * 100) / full : 0;
  const theoryNg = theoryFull > 0 && ((theory ?? 0) * 100) / theoryFull < scale.failBelow;
  const practicalNg = practicalFull > 0 && ((practical ?? 0) * 100) / practicalFull < scale.failBelow;
  const ng = theoryNg || practicalNg;
  const band = bandFor(scale, percent);
  if (ng || !band) return { ...base, total, percent: round2(percent), letter: "NG", gpa: 0, remark: "Not graded", ng: true, complete: true };
  return { ...base, total, percent: round2(percent), letter: band.letter, gpa: band.gpa, remark: band.remark, ng: false, complete: true };
}

export function overallGrade(scale: Scale, results: SubjectResult[]) {
  const counted = results.filter((r) => r.gpa != null);
  const complete = results.length > 0 && results.every((r) => r.complete);
  const ng = results.some((r) => r.ng);
  const weighted = counted.length > 0 && counted.every((r) => (r.creditHours ?? 0) > 0);
  const weights = counted.map((r) => (weighted ? r.creditHours! : 1));
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const gpa = complete && weightSum > 0 ? round2(counted.reduce((sum, r, i) => sum + r.gpa! * weights[i], 0) / weightSum) : null;
  const bands = byMinDesc(scale.bands);
  const band = gpa == null ? null : bands.find((b, i) => gpa > (bands[i + 1]?.gpa ?? 0)) ?? null;
  const letter = !complete ? "" : ng ? "NG" : (band?.letter ?? "NG");
  const remark = !complete ? "" : ng ? "Not graded" : (band?.remark ?? "");
  const total = results.reduce((a, r) => a + (r.total ?? 0), 0);
  const full = results.reduce((a, r) => a + r.full, 0);
  return { gpa, letter, remark, ng, complete, total, full, percent: full > 0 ? round2((total / full) * 100) : 0 };
}

export function assignRanks<T extends { overall: ReturnType<typeof overallGrade> }>(rows: T[]) {
  const eligible = rows
    .filter((r) => r.overall.complete && !r.overall.ng && r.overall.gpa != null)
    .sort((a, b) => b.overall.gpa! - a.overall.gpa! || b.overall.total - a.overall.total);
  const ranks = new Map<T, number>();
  eligible.forEach((row, i) => {
    const prev = eligible[i - 1];
    const tied = prev && prev.overall.gpa === row.overall.gpa && prev.overall.total === row.overall.total;
    ranks.set(row, tied ? ranks.get(prev)! : i + 1);
  });
  return ranks;
}

export const formatMark = (n: number | null | undefined) => (n == null ? "" : Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, ""));
