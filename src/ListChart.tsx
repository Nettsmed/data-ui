"use client";
// `ListChart` (DESIGN.md § Chart, lists): one bar or line point per bucket of a list (a status, an ordning, a lokallag,
// a month), stacked by colour series. Every figure arrives computed: `values` per series and `total` over the bar.
// «Andre» is an ordinary point the app folds (`folded`); the package never folds, sums or sorts. Each bucket is a button
// (↵/Space selects it as the list's filter, ← → move); the selected bucket is marked with `--chart-select`.
// «Vis som tabell» (URL `tabell=`) hands the same points to the app's `renderTable`.
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { axis, countAxis } from "./format";
import { axisTicks, countTicks } from "./ticks";
import { useChartTable } from "./chart-table";
import { useWidth } from "./use-width";
import type { ListPoint } from "./types";

/** What the values count: `kr` = øre (axis in k/mill), `count` = rows (whole-number axis). */
export type ListUnit = "kr" | "count";

export type ListChartProps = {
  title: string;
  points: ListPoint[];
  /** Colour series in stack order (bottom first); a point's `values` is keyed by these names. */
  series: string[];
  kind: "bars" | "line";
  unit: ListUnit;
  /** The app's formatter for a value or total («12 søknader», «45 000 kr»). */
  format: (n: number) => string;
  selected?: string | undefined;
  /** Called with the pressed bucket; without it the buckets are read-only (no buttons). */
  onSelect?: ((key: string, label: string) => void) | undefined;
  /** When set, `?tabell=<id>` swaps this chart for what `renderTable` returns (the app's table). */
  tableId?: string | undefined;
  /** The app's table for the same points; without it `tableId` has no effect (the package imports no table). */
  renderTable?: ((t: ListChartTableProps) => ReactNode) | undefined;
};

/** What `renderTable` gets: the chart's own points, series and formatter, to be shown as the app's table. */
export type ListChartTableProps = {
  title: string; points: ListPoint[]; series: string[]; format: (n: number) => string; selected?: string | undefined;
  onSelect?: ((key: string, label: string) => void) | undefined;
};

/** The class that gives series `i` its colour (`--ls`); six token colours, then they repeat. */
export const seriesClass = (i: number) => `ls${i % 6}`;

export function ListChart(props: ListChartProps) {
  const { title, points, series, format, selected, onSelect, tableId, renderTable } = props;
  const asTable = useChartTable(tableId ?? "")[0];
  if (tableId && asTable && renderTable) {
    return <>{renderTable({ title, points, series, format, selected, onSelect })}</>;
  }
  return <div className="zchart lchart"><ListPlot {...props} /></div>;
}

// --- Geometry: where things go. The only maths here is layout (ADR 0001). ---

const H = 240; // plot height in px, axes included
const PAD = { l: 56, r: 12, t: 22, b: 28 };
const NARROW = 520; // under this width the tip sits under the plot
const TIP_W = 228; // .tip width
const CHAR_PX = 7; // a rough width of one 12px label character

type Geometry = {
  n: number; width: number; plotH: number; band: number;
  x: (i: number) => number; y: (v: number) => number;
};

function geometry(n: number, width: number, ticks: number[]): Geometry {
  const plotW = Math.max(10, width - PAD.l - PAD.r);
  const plotH = H - PAD.t - PAD.b;
  const band = plotW / Math.max(1, n);
  const lo = ticks[0] ?? 0;
  const hi = ticks.at(-1) ?? 1;
  return {
    n, width, plotH, band,
    x: (i) => PAD.l + band * (i + 0.5),
    y: (v) => PAD.t + ((hi - v) / (hi - lo || 1)) * plotH,
  };
}

/** A drawn segment of a stacked bar: its series and the value positions of its two ends. */
type Segment = { s: number; from: number; to: number };

/**
 * Where each series' segment sits in a stacked bar: positive values stack up from 0, negative ones down. These are
 * drawing positions, not a figure: what the bar says is its `total`, as the app gave it.
 */
function stack(p: ListPoint, series: string[]): Segment[] {
  const out: Segment[] = [];
  let up = 0;
  let down = 0;
  series.forEach((name, s) => {
    const v = p.values[name] ?? 0;
    if (v === 0) return;
    if (v > 0) { out.push({ s, from: up, to: up + v }); up = up + v; }
    else { out.push({ s, from: down, to: down + v }); down = down + v; }
  });
  return out;
}

/** The values the y axis must reach: each stack's ends and the totals for bars, every series value for lines. */
function extents(points: ListPoint[], series: string[], kind: "bars" | "line"): number[] {
  return points.filter((p) => !p.empty).flatMap((p) => kind === "line"
    ? series.map((name) => p.values[name] ?? 0)
    : [p.total, ...stack(p, series).flatMap((g) => [g.from, g.to])]);
}

/** A label cut to fit `px` («Kristiansand…»); the full label is in the button's name and the tip. */
function fit(label: string, px: number): string {
  const max = Math.floor(px / CHAR_PX);
  if (max < 2) return "";
  return label.length <= max ? label : `${label.slice(0, Math.max(1, max - 1))}…`;
}

function ListPlot(p: ListChartProps) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const tipDomId = useId();
  const values = extents(p.points, p.series, p.kind);
  const ticks = p.unit === "count" ? countTicks(values) : axisTicks(values);
  const g = geometry(p.points.length, width, ticks);
  const tip = hover === null || hover >= g.n ? null : hover;
  const narrow = width > 0 && width < NARROW;
  return (
    <div ref={ref} className="zplot lplot-list">
      {width > 0 && (
        <svg width={width} height={H} aria-hidden="true">
          <Grid ticks={ticks} g={g} unit={p.unit} />
          <Highlight points={p.points} g={g} hover={tip} selected={p.selected} kind={p.kind} />
          {p.kind === "bars"
            ? <Bars points={p.points} series={p.series} g={g} format={p.format} />
            : <Lines points={p.points} series={p.series} g={g} hover={tip} selected={p.selected} />}
          <XLabels points={p.points} g={g} selected={p.selected} />
        </svg>
      )}
      <Buckets {...p} g={g} tipDomId={tipDomId} tip={tip} setHover={setHover} />
      {tip !== null && (
        <ListTip point={p.points[tip]!} series={p.series} format={p.format} id={tipDomId} select={!!p.onSelect}
          style={narrow ? { position: "static", width: "auto", marginTop: 8 } : besideColumn(g, tip)} />
      )}
    </div>
  );
}

/** The tip beside the column, on the side with room, never over the bucket it describes. */
function besideColumn(g: Geometry, i: number): CSSProperties {
  const gap = g.band / 2 + 8;
  const x = g.x(i);
  const room = Math.max(0, g.width - TIP_W);
  return x > g.width / 2
    ? { top: PAD.t, right: Math.min(room, g.width - x + gap) }
    : { top: PAD.t, left: Math.min(room, x + gap) };
}

function Grid({ ticks, g, unit }: { ticks: number[]; g: Geometry; unit: ListUnit }) {
  return (
    <g className="zgrid">
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={PAD.l} x2={g.width - PAD.r} y1={g.y(t)} y2={g.y(t)}
            className={t === 0 || i === 0 ? "base" : undefined} />
          <text x={PAD.l - 8} y={g.y(t)} dy="0.32em" textAnchor="end">{unit === "kr" ? axis(t) : countAxis(t)}</text>
        </g>
      ))}
    </g>
  );
}

/** Highlight first, marks on top: a selected or hovered bucket never covers a bar or a line. */
function Highlight({ points, g, hover, selected, kind }: {
  points: ListPoint[]; g: Geometry; hover: number | null; selected?: string | undefined; kind: "bars" | "line";
}) {
  const sel = points.findIndex((q) => q.key === selected);
  const band = (i: number, cls: string) => (
    <rect key={cls} className={cls} x={g.x(i) - (g.band - 2) / 2} y={PAD.t} width={Math.max(1, g.band - 2)}
      height={g.plotH} rx={4} />
  );
  return (
    <>
      {sel >= 0 && band(sel, "zband sel")}
      {kind === "bars" && hover !== null && hover !== sel && band(hover, "zband")}
      {kind === "line" && hover !== null && (
        <line className="zcross" x1={g.x(hover)} x2={g.x(hover)} y1={PAD.t} y2={PAD.t + g.plotH} />
      )}
    </>
  );
}

/** Stacked bars, one segment per series, the app's `total` over each bar when there is room. */
function Bars({ points, series, g, format }: {
  points: ListPoint[]; series: string[]; g: Geometry; format: (n: number) => string;
}) {
  const w = Math.max(4, Math.min(40, g.band * 0.62));
  return (
    <g className="lbars">
      {points.map((q, i) => {
        if (q.empty) return null;
        const segs = stack(q, series);
        const label = format(q.total);
        const top = segs.length === 0 ? g.y(0) : Math.min(g.y(0), ...segs.map((s) => g.y(s.to)));
        return (
          <g key={q.key} className={q.folded ? "lbar folded" : "lbar"}>
            {segs.map((s) => {
              const y0 = g.y(s.from);
              const y1 = g.y(s.to);
              return (
                <rect key={s.s} className={`lseg ${seriesClass(s.s)}`} x={g.x(i) - w / 2} y={Math.min(y0, y1)}
                  width={w} height={Math.max(1, Math.abs(y1 - y0))} />
              );
            })}
            {label.length * CHAR_PX <= g.band + 4 && (
              <text className="ltotal" x={g.x(i)} y={top - 6} textAnchor="middle">{label}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** One line per series; an `empty` bucket breaks the line. */
function Lines({ points, series, g, hover, selected }: {
  points: ListPoint[]; series: string[]; g: Geometry; hover: number | null; selected?: string | undefined;
}) {
  const sel = points.findIndex((q) => q.key === selected);
  const path = (name: string) => {
    let pen = "M";
    return points.map((q, i) => {
      if (q.empty) { pen = "M"; return ""; }
      const d = `${pen}${g.x(i)},${g.y(q.values[name] ?? 0)}`;
      pen = "L";
      return d;
    }).join("");
  };
  const dots = (i: number) => points[i] && !points[i].empty ? series.map((name, s) => (
    <circle key={`${i}-${name}`} className={`ldot ${seriesClass(s)}`} cx={g.x(i)}
      cy={g.y(points[i]!.values[name] ?? 0)} r={4.5} />
  )) : null;
  return (
    <g className="llines">
      {series.map((name, s) => <path key={name} className={`lline ${seriesClass(s)}`} d={path(name)} />)}
      {sel >= 0 && dots(sel)}
      {hover !== null && hover !== sel && dots(hover)}
    </g>
  );
}

/** Bucket labels that never collide: cut to the band, every second or more when the band is narrow. */
function XLabels({ points, g, selected }: { points: ListPoint[]; g: Geometry; selected?: string | undefined }) {
  const every = Math.max(1, Math.ceil(36 / g.band));
  return (
    <g className="zx">
      {points.map((q, i) => {
        const on = q.key === selected;
        if (!on && i % every !== 0) return null;
        const t = fit(q.label, g.band * every - 6);
        return t ? (
          <text key={q.key} x={g.x(i)} y={H - 8} textAnchor="middle"
            className={[on ? "on" : "", q.folded ? "folded" : ""].join(" ").trim() || undefined}>{t}</text>
        ) : null;
      })}
    </g>
  );
}

/** The figures of one bucket, as the app gave them: each series, then the total. */
function ListTip({ point, series, format, id, select, style }: {
  point: ListPoint; series: string[]; format: (n: number) => string; id: string; select: boolean;
  style: CSSProperties;
}) {
  return (
    <div className="tip" role="tooltip" id={id} style={style}>
      <div className="strong" style={{ fontWeight: 600, marginBottom: 6 }}>{point.label}</div>
      {point.empty ? <div className="tip-row"><span className="k">Ingen rader</span></div> : <>
        {series.length > 1 && series.map((name, s) => (
          <div className="tip-row" key={name}>
            <span className="k"><i className={`sw lsw ${seriesClass(s)}`} aria-hidden="true" />{name}</span>
            <span className="num">{format(point.values[name] ?? 0)}</span>
          </div>
        ))}
        <div className="tip-row">
          <span className="k">Totalt</span>
          <span className="num strong">{format(point.total)}</span>
        </div>
      </>}
      {select && <div className="tip-foot"><span className="kbd">↵</span>Filtrer listen</div>}
    </div>
  );
}

/** The accessible name of a bucket: its label, the total and each series, as the app formatted them. */
export function bucketLabel(q: ListPoint, series: string[], format: (n: number) => string): string {
  if (q.empty) return `${q.label}: ingen rader`;
  const parts = series.length > 1 ? `, ${series.map((name) => `${name} ${format(q.values[name] ?? 0)}`).join(", ")}` : "";
  return `${q.label}: ${format(q.total)}${parts}`;
}

/** One button per bucket over the plot: click/↵/Space selects, ← → move, hover/focus shows the tip. */
function Buckets(p: ListChartProps & {
  g: Geometry; tipDomId: string; tip: number | null; setHover: (i: number | null) => void;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Escape" && p.tip === i) { p.setHover(null); e.preventDefault(); return; }
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
    if (next >= 0 && next < p.g.n) { buttons.current[next]?.focus(); e.preventDefault(); }
  };
  const style: CSSProperties = {
    left: PAD.l, right: PAD.r, top: PAD.t, height: p.g.plotH,
    gridTemplateColumns: `repeat(${Math.max(1, p.g.n)},minmax(0,1fr))`,
  };
  const onSelect = p.onSelect;
  if (!onSelect) {
    return (
      <div className="zcols" role="list" aria-label={p.title} style={style} onMouseLeave={() => p.setHover(null)}>
        {p.points.map((q, i) => (
          <div key={q.key} role="listitem" className="zcol static" aria-label={bucketLabel(q, p.series, p.format)}
            onMouseEnter={() => p.setHover(i)} />
        ))}
      </div>
    );
  }
  return (
    <div className="zcols" role="group" aria-label={p.title} style={style} onMouseLeave={() => p.setHover(null)}>
      {p.points.map((q, i) => (
        <button key={q.key} type="button" className="zcol" ref={(el) => { buttons.current[i] = el; }}
          aria-label={bucketLabel(q, p.series, p.format)} aria-pressed={q.key === p.selected}
          aria-describedby={p.tip === i ? p.tipDomId : undefined}
          onClick={() => onSelect(q.key, q.label)}
          onMouseEnter={() => p.setHover(i)} onFocus={() => p.setHover(i)}
          onBlur={() => p.setHover(null)} onKeyDown={(e) => key(i, e)} />
      ))}
    </div>
  );
}
