import { BS_MONTHS } from "./bs";

export const MONTH_OPTIONS = BS_MONTHS.map((name, i) => ({ value: String(i + 1), label: name }));

export const METHOD_LABEL = { cash: "Cash", cheque: "Cheque", bank: "Bank deposit", qr: "QR" } as const;

export type InvoiceStatus = "due" | "partial" | "paid" | "void";
export type PillStatus = "paid" | "due" | "overdue" | "pending" | "rejected";

export function displayStatus(status: InvoiceStatus, dueOn: string, today: string): { pill: PillStatus; label: string; key: "due" | "partial" | "paid" | "void" | "overdue" } {
  if (status === "void") return { pill: "rejected", label: "Void", key: "void" };
  if (status === "paid") return { pill: "paid", label: "Paid", key: "paid" };
  if (dueOn < today) return { pill: "overdue", label: status === "partial" ? "Partial, overdue" : "Overdue", key: "overdue" };
  if (status === "partial") return { pill: "pending", label: "Partial", key: "partial" };
  return { pill: "due", label: "Due", key: "due" };
}

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function below100(n: number) {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
}

function below1000(n: number) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  return [hundreds && `${ONES[hundreds]} hundred`, rest && below100(rest)].filter(Boolean).join(" ");
}

function wholeInWords(n: number) {
  if (n === 0) return "zero";
  const parts: [number, string][] = [[Math.floor(n / 10_000_000), "crore"], [Math.floor(n / 100_000) % 100, "lakh"], [Math.floor(n / 1000) % 100, "thousand"]];
  const words = parts.filter(([v]) => v).map(([v, unit]) => `${below100(v)} ${unit}`);
  const rest = n % 1000;
  if (rest) words.push(below1000(rest));
  return words.join(" ");
}

export function amountInWords(paisa: number) {
  const rupees = Math.floor(paisa / 100);
  const cents = paisa % 100;
  const text = `${wholeInWords(rupees)} rupees${cents ? ` and ${below100(cents)} paisa` : ""} only`;
  return text[0].toUpperCase() + text.slice(1);
}
