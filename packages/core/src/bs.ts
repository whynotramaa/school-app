import table from "./bs-calendar.json";

export type BsDate = { year: number; month: number; day: number };

export const BS_MONTHS = ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Asoj", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"] as const;
export const BS_MONTHS_NE = ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"] as const;

const MONTHS = table.months as Record<string, number[]>;
const FIRST_YEAR = Math.min(...Object.keys(MONTHS).map(Number));
const LAST_YEAR = Math.max(...Object.keys(MONTHS).map(Number));
const ANCHOR_UTC = Date.parse(`${table.anchor.ad}T00:00:00Z`);
const DAY_MS = 86_400_000;
const BS_START_AD = table.anchor.ad;

export const BS_YEAR_RANGE = [FIRST_YEAR, LAST_YEAR] as const;

export function daysInBsMonth(year: number, month: number) {
  const days = MONTHS[year]?.[month - 1];
  if (!days) throw new RangeError(`BS ${year}-${month} is outside the calendar table`);
  return days;
}

const toUtc = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const toIso = (utc: number) => new Date(utc).toISOString().slice(0, 10);

export function adToBs(iso: string): BsDate {
  let remaining = Math.round((toUtc(iso) - ANCHOR_UTC) / DAY_MS);
  if (remaining < 0) throw new RangeError(`${iso} is before BS ${FIRST_YEAR}`);
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
    for (let month = 1; month <= 12; month++) {
      const days = MONTHS[year][month - 1];
      if (remaining < days) return { year, month, day: remaining + 1 };
      remaining -= days;
    }
  }
  throw new RangeError(`${iso} is after BS ${LAST_YEAR}`);
}

export function bsToAd({ year, month, day }: BsDate): string {
  if (day < 1 || day > daysInBsMonth(year, month)) throw new RangeError(`BS ${year}-${month}-${day} does not exist`);
  let offset = day - 1;
  for (let y = FIRST_YEAR; y < year; y++) offset += MONTHS[y].reduce((a, b) => a + b, 0);
  for (let m = 1; m < month; m++) offset += MONTHS[year][m - 1];
  return toIso(ANCHOR_UTC + offset * DAY_MS);
}

export const todayIso = () => new Date(Date.now() + 5.75 * 3_600_000).toISOString().slice(0, 10);
export const todayBs = () => adToBs(todayIso());

export function addDays(iso: string, days: number) {
  return toIso(toUtc(iso) + days * DAY_MS);
}

export function daysBetween(from: string, to: string) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export function weekday(iso: string) {
  return new Date(toUtc(iso)).getUTCDay();
}

export function formatBs(iso: string | null | undefined, style: "long" | "short" | "month" = "long") {
  if (!iso) return "";
  if (iso.slice(0, 10) < BS_START_AD) return iso.slice(0, 10);
  const { year, month, day } = adToBs(iso);
  const name = BS_MONTHS[month - 1];
  if (style === "month") return `${name} ${year}`;
  if (style === "short") return `${day} ${name.slice(0, 3)}`;
  return `${day} ${name} ${year}`;
}

export function formatAd(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(toUtc(iso)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function bsMonthStart(year: number, month: number) {
  return bsToAd({ year, month, day: 1 });
}

export function bsMonthEnd(year: number, month: number) {
  return bsToAd({ year, month, day: daysInBsMonth(year, month) });
}
