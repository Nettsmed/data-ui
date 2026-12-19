// Axis geometry (DESIGN.md § Chart): where the ticks of a y axis go. Layout, not a figure the user reads as a
// result, so it lives in the package (ADR 0001). Values are øre (or a ratio); the output is round tick positions.

/** Round y-axis steps for values (øre): 3–4 ticks, the first at 0 or below it when a value is negative. */
export function axisTicks(values: number[]): number[] {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 100_000;
  const raw = span / 3;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  // Candidates through the next magnitude so a negative span can still fit in ≤ 4 ticks (DESIGN.md § Chart).
  const candidates = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].map((f) => f * magnitude);
  const step = candidates.find((s) => {
    if (s < raw) return false;
    return Math.ceil(max / s) - Math.floor(min / s) + 1 <= 4;
  })!;
  const ticks: number[] = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) ticks.push(t);
  return ticks.at(-1)! < max ? [...ticks, ticks.at(-1)! + step] : ticks;
}

/**
 * Y-axis for a balance line (DESIGN.md § Chart): from 0 like `axisTicks` when zero is near the data, otherwise 3–5
 * round steps around the values, so a balance that moves within a band is not drawn flat at the top of the plot.
 * «Near» = the lowest value is at most half the highest, or the values reach 0 or below.
 */
export function balanceTicks(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (values.length === 0 || min <= 0 || min <= max / 2) return axisTicks(values);
  const raw = (max - min) / 3 || max / 10;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10, 20].map((f) => f * magnitude)
    .find((s) => s >= raw && Math.ceil(max / s) - Math.floor(min / s) + 1 <= 5)!;
  const ticks: number[] = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) ticks.push(t);
  if (ticks.length < 2) { const t = ticks[0] ?? 0; return [t - step, t, t + step]; } // flat: the line in the middle
  return ticks.at(-1)! < max ? [...ticks, ticks.at(-1)! + step] : ticks;
}

/**
 * Y-axis for counts (rows in a list): whole-number steps, 2–4 ticks from 0 (or below it), never a fractional tick.
 * An all-zero or empty list still gets the axis 0–1.
 */
export function countTicks(values: number[]): number[] {
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const raw = (max - min) / 3;
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].map((f) => f * magnitude).filter(Number.isInteger)
    .find((s) => s >= raw && Math.ceil(max / s) - Math.floor(min / s) + 1 <= 4) ?? 100 * magnitude;
  const ticks: number[] = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) ticks.push(t);
  return ticks.at(-1)! < max ? [...ticks, ticks.at(-1)! + step] : ticks;
}
