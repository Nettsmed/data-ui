// Formatting only (DESIGN.md § Tall og beløp): every number arrives computed by the app. Amounts are in øre.
// nb-NO already gives a no-break space as thousands separator and U+2212 as the minus sign.
const whole = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const NBSP = " ";
const MINUS = "−";

/** Whole kroner from øre, no unit (tables with «kr» in the head). */
export const kroner = (ore: number) => whole.format(Math.round(ore / 100) || 0); // never «−0»
/** Whole kroner with «kr» behind (KPI fields and text). */
export const kr = (ore: number) => `${kroner(ore)}${NBSP}kr`;
/** Always signed: +44 200 / −8 400. */
export const signed = (ore: number) => (Math.round(ore / 100) > 0 ? "+" : "") + kroner(ore);
/** Signed percent with one decimal: +9,4 %. A null ratio (nothing to compare with) is a dash. */
export const percent = (ratio: number | null) =>
  ratio === null ? "—"
    : `${ratio > 0 ? "+" : ratio < 0 ? MINUS : ""}${oneDecimal.format(Math.abs(ratio) * 100)}${NBSP}%`;
/** Liquidity ratio to two decimals for display only; null is «Ingen verdi». */
export const ratio = (value: number | null) =>
  value === null || !Number.isFinite(value) ? "Ingen verdi" : twoDecimals.format(value);
/** A change in a liquidity ratio, signed: +0,12 / −0,08. */
export const signedRatio = (change: number) => `${change > 0 ? "+" : change < 0 ? MINUS : ""}${ratio(Math.abs(change))}`;

/** Axis label in thousands and millions, only on axes: 150k, 1,2 mill. */
export function axis(ore: number): string {
  const n = ore / 100;
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  if (abs >= 1_000_000) return `${sign}${oneDecimal.format(abs / 1_000_000).replace(/,0$/, "")}${NBSP}mill`;
  if (abs >= 1_000) return `${sign}${whole.format(abs / 1_000)}k`;
  return `${sign}${whole.format(abs)}`;
}

/** Axis label for a count (rows, søknader): whole numbers, 1 200 / 12k. */
export function countAxis(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  return abs >= 10_000 ? `${sign}${whole.format(abs / 1_000)}k` : `${sign}${whole.format(abs)}`;
}

const MONTHS = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober",
  "november", "desember"];
const SHORT = ["jan.", "feb.", "mars", "apr.", "mai", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "des."];
const m = (month: string) => Number(month.slice(5, 7)) - 1;
/** «okt.» */
export const monthShort = (month: string) => SHORT[m(month)];
/** «oktober 2026» */
export const monthLong = (month: string) => `${MONTHS[m(month)]} ${month.slice(0, 4)}`;
/** «des. 2025–nov. 2026» */
export const period = (from: string, to: string) =>
  `${SHORT[m(from)]} ${from.slice(0, 4)}–${SHORT[m(to)]} ${to.slice(0, 4)}`;
/** dd.mm.åååå */
export const date = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
