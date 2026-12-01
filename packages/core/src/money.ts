const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatPaisa(paisa: number, symbol = true) {
  const text = rupees.format(paisa / 100);
  return symbol ? `Rs ${text}` : text;
}

export function formatCompactPaisa(paisa: number) {
  const r = Math.abs(paisa) / 100;
  const sign = paisa < 0 ? "-" : "";
  const trim = (n: number) => String(Number(n.toFixed(n >= 10 ? 0 : 1)));
  if (r >= 1e7) return `${sign}Rs ${trim(r / 1e7)} crore`;
  if (r >= 1e5) return `${sign}Rs ${trim(r / 1e5)} lakh`;
  if (r >= 1e3) return `${sign}Rs ${trim(r / 1e3)} thousand`;
  return `${sign}Rs ${Math.round(r)}`;
}
