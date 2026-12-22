import table from "./bs-calendar.json";

export type BsDate = { year: number; month: number; day: number };

export const BS_MONTHS = ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Asoj", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"] as const;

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

const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => MONTHS[FIRST_YEAR + i]);
const STARTS = YEARS.flat().reduce<number[]>((starts, days) => [...starts, starts[starts.length - 1] + days], [0]);

export function adToBs(iso: string): BsDate {
  const offset = Math.round((toUtc(iso) - ANCHOR_UTC) / DAY_MS);
  if (offset < 0) throw new RangeError(`${iso} is before BS ${FIRST_YEAR}`);
  if (!(offset < STARTS[STARTS.length - 1])) throw new RangeError(`${iso} is after BS ${LAST_YEAR}`);
  let low = 0;
  let high = STARTS.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (STARTS[mid] <= offset) low = mid;
    else high = mid;
  }
  return { year: FIRST_YEAR + Math.floor(low / 12), month: (low % 12) + 1, day: offset - STARTS[low] + 1 };
}

export function bsToAd({ year, month, day }: BsDate): string {
  if (day < 1 || day > daysInBsMonth(year, month)) throw new RangeError(`BS ${year}-${month}-${day} does not exist`);
  return toIso(ANCHOR_UTC + (STARTS[(year - FIRST_YEAR) * 12 + month - 1] + day - 1) * DAY_MS);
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

const AD = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatAd(iso: string | null | undefined) {
  if (!iso) return "";
  return AD.format(toUtc(iso));
}

export function bsMonthStart(year: number, month: number) {
  return bsToAd({ year, month, day: 1 });
}

export function bsMonthEnd(year: number, month: number) {
  return bsToAd({ year, month, day: daysInBsMonth(year, month) });
}
