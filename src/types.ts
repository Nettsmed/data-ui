// Types of the values that arrive at a component. Every figure in them is computed by the app (ADR 0001): a component
// reads them, formats them and draws them, and never adds up, subtracts or compares them to decide a tone.

/** A change against the comparison: amount in øre (or a ratio's points), ratio as a fraction, null with nothing to compare. */
export type Change = { amount: number; ratio: number | null };

/** The tone of a change, decided by the app (success good, warning bad); never derived from the sign of `amount`. */
export type Direction = "good" | "bad" | "neutral";

export type ChartPoint = {
  month: string; value: number; previous: number; change: { amount: number; ratio: number | null };
  /** The date a month that is not over is cut at (the snapshot date), computed by the app; the month is then labelled «t.o.m. 4.». */
  through?: string;
};

/** What a dragged chart range adds up to (DESIGN.md § Chart, zoom), computed by the app and handed to `Chart`. */
export type RangeSummary =
  | { from: string; to: string; flow: true; total: number; previous: number; change: Change }
  | { from: string; to: string; flow: false; first: number; last: number; change: Change };

/** One calendar year in a year chart: twelve values, January first, null where the year has no month yet. */
export type YearSeries = { year: number; values: (number | null)[]; through: number; partial: boolean };

/** One month of `DetailChart`; `value`, `previous` and `unadjusted` are null where the month has no figure. */
export type DetailPoint = {
  month: string; inPeriod: boolean; value: number | null; previous: number | null; unadjusted: number | null;
};

/** One laid-out treemap tile; x and w in the layout width, y and h in percent. */
export type Tile = { key: string; name: string; net: number; share: number; x: number; y: number; w: number; h: number };
