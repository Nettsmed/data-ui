// Pure helpers for `ListChart`, its legend and an app's own table: no "use client", so a server component can call them.
import type { ListPoint } from "./types";

/** The class that gives series `i` its colour (`ls0`–`ls5` in data-ui.css); six token colours, then they repeat. */
export const seriesClass = (i: number) => `ls${i % 6}`;

/** The accessible name of a bucket: its label, the total and each series, as the app formatted them. */
export function bucketLabel(q: ListPoint, series: string[], format: (n: number) => string): string {
  if (q.empty) return `${q.label}: ingen rader`;
  const parts = series.length > 1 ? `, ${series.map((name) => `${name} ${format(q.values[name] ?? 0)}`).join(", ")}` : "";
  return `${q.label}: ${format(q.total)}${parts}`;
}
