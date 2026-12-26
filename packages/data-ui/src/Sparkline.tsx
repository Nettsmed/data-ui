// `Sparkline` (DESIGN.md § KpiField): scale only; nothing here is shown as a number.

/** The lowest and highest of `values` (scale only; nothing here is shown as a number). */
function extent(values: number[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return [lo, hi];
}

/**
 * A KPI field's trend (DESIGN.md § KpiField): the period's months as small bars for flows (from 0, the last month in
 * the series colour) or a line with an end dot for balances (scaled to its own range). Decorative: the figures are in
 * the field and on the metric's page, so it is hidden from screen readers.
 */
export function Sparkline({ values, kind }: { values: number[]; kind: "bar" | "line" }) {
  const W = 96;
  const H = 32;
  if (values.length < 2) return null;
  const band = W / values.length;
  if (kind === "bar") {
    const [min, max] = extent([0, ...values]);
    const y = (v: number) => H - 1 - ((v - min) / (max - min || 1)) * (H - 2);
    return (
      <svg className="spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {values.map((v, i) => (
          <rect key={i} className={i === values.length - 1 ? "now" : undefined} x={i * band + band * 0.15}
            width={band * 0.7} y={Math.min(y(v), y(0))} height={Math.max(1, Math.abs(y(v) - y(0)))} rx={1} />
        ))}
      </svg>
    );
  }
  const [min, max] = extent(values);
  const y = (v: number) => H - 3 - ((v - min) / (max - min || 1)) * (H - 6);
  const x = (i: number) => i * band + band / 2;
  const last = values.length - 1;
  return (
    <svg className="spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
      <circle cx={x(last)} cy={y(values[last]!)} r={2.5} />
    </svg>
  );
}
