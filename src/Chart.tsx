"use client";
// `Chart` (DESIGN.md § Chart): bars for monthly values, a line for balances. One series colour; the comparison year is
// a mark across the bar (a grey line on line charts). The axis is derived here with `axisTicks`/`balanceTicks`.
// Every month is a button that opens the drill-down; ← → move between months. Numbers come computed.
// Hover/focus shows `.tip`; «Vis som tabell» (URL `tabell=`) hands the same points to the app's `renderTable`.
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { axis, kr, monthShort, percent, period, signed } from "./format";
import { axisTicks, balanceTicks } from "./ticks";
import { monthName, monthTitle, tipStyle } from "./tip";
import { useChartTable } from "./chart-table";
import { useWidth } from "./use-width";
import type { ChartPoint, RangeSummary } from "./types";

type Props = {
  title: string;
  kind: "bar" | "line";
  points: ChartPoint[];
  selected?: string | undefined;
  onSelect: (month: string) => void;
  /** Series names in the tip, the months' labels and table heads (defaults match `Legend`). */
  currentLabel?: string;
  /** Null: no comparison, so the plot, the tip and the labels show the month's own amount only. */
  priorLabel?: string | null;
  /** When set, `?tabell=<id>` swaps this chart for what `renderTable` returns (the app's table). */
  tableId?: string;
  /** The app's table for the same points; without it `tableId` has no effect (the package imports no table). */
  renderTable?: (t: ChartTableProps) => ReactNode;
  /** Drag-to-zoom and the range line over the plot; off in narrow or static places (Spør AI, reports). */
  zoom?: boolean;
  /**
   * What the visible months add up to, computed by the app (a chart adds nothing up). Absent: the zoom bar shows the
   * months and no sum.
   */
  summarize?: ((visible: ChartPoint[]) => RangeSummary) | undefined;
};

/** What `renderTable` gets: the chart's own points and labels, to be shown as the app's table. */
export type ChartTableProps = {
  title: string; points: ChartPoint[]; selected?: string | undefined; onSelect: (month: string) => void;
  currentLabel: string;
  /** Always a string: with `priorLabel={null}` it is «Året før», and the app leaves out its own prior and change columns. */
  priorLabel: string;
};

/**
 * Tooltip content for a month (same figures as `aria-label` / the table). `prior` null: nothing is compared, so the
 * year before and the change are left out; the point's 0 is not a figure.
 */
function PointTip({ point, current, prior, id, style }: {
  point: ChartPoint; current: string; prior: string | null; id: string; style: CSSProperties;
}) {
  return (
    <div className="tip" role="tooltip" id={id} style={style}>
      <div className="strong" style={{ fontWeight: 600, marginBottom: 6 }}>{monthTitle(point.month, point.through)}</div>
      <div className="tip-row">
        <span className="k"><i className="sw cur" aria-hidden="true" />{current}</span>
        <span className="num strong">{kr(point.value)}</span>
      </div>
      {prior !== null && <>
        <div className="tip-row">
          <span className="k"><i className="sw tick" aria-hidden="true" />{prior}</span>
          <span className="num">{kr(point.previous)}</span>
        </div>
        <div className="tip-row">
          <span className="k">Endring</span>
          <span className="num strong">{signed(point.change.amount)} kr · {percent(point.change.ratio)}</span>
        </div>
      </>}
      <div className="tip-foot"><span className="kbd">↵</span>Se posteringer</div>
    </div>
  );
}

export function Chart({
  title, kind, points, selected, onSelect, currentLabel = "Valgt periode", priorLabel = "Året før", tableId,
  renderTable, zoom = true, summarize,
}: Props) {
  const asTable = useChartTable(tableId ?? "")[0];
  if (tableId && asTable && renderTable) {
    return <>{renderTable({ title, points, selected, onSelect, currentLabel, priorLabel: priorLabel ?? "Året før" })}</>;
  }
  return (
    <ZoomChart key={points.map((p) => p.month).join()} title={title} kind={kind} points={points}
      selected={selected} zoomable={zoom} comparison={priorLabel} onSelect={onSelect} currentLabel={currentLabel}
      summarize={summarize} />
  );
}

// --- Monthly chart (DESIGN.md § Chart): an SVG plot under one button per month, drag to zoom on a range. ---

const H = 240; // plot height in px, axes included
const PAD = { l: 64, r: 16, t: 14, b: 28 };
const DRAG_PX = 8; // a press that moves further than this is a zoom drag, not a click
const NARROW = 520; // under this width the tip sits under the plot
const TIP_W = 228; // .tip width

type Geometry = {
  n: number; width: number; plotH: number; band: number; hasZero: boolean;
  x: (i: number) => number; y: (v: number) => number; index: (px: number) => number;
};

function geometry(n: number, width: number, ticks: number[]): Geometry {
  const plotW = Math.max(10, width - PAD.l - PAD.r);
  const plotH = H - PAD.t - PAD.b;
  const band = plotW / Math.max(1, n);
  const lo = ticks[0] ?? 0;
  const hi = ticks.at(-1) ?? 1;
  return {
    n, width, plotH, band, hasZero: lo <= 0 && hi >= 0,
    x: (i) => PAD.l + band * (i + 0.5),
    y: (v) => PAD.t + ((hi - v) / (hi - lo || 1)) * plotH,
    index: (px) => Math.min(n - 1, Math.max(0, Math.floor((px - PAD.l) / band))),
  };
}

function ZoomChart(props: {
  title: string; kind: "bar" | "line"; points: ChartPoint[]; selected?: string | undefined;
  onSelect: (month: string) => void; currentLabel: string; zoomable: boolean;
  comparison: string | null; summarize?: ((visible: ChartPoint[]) => RangeSummary) | undefined;
}) {
  const { points, kind } = props;
  const zoomable = props.zoomable && points.length > 3;
  const all: [number, number] = [0, points.length - 1];
  const [view, setView] = useState(all);
  const [a, b] = view[1] < points.length ? view : all;
  const visible = points.slice(a, b + 1);
  const zoomed = a > 0 || b < points.length - 1;
  const values = visible.flatMap((p) => (props.comparison === null ? [p.value] : [p.value, p.previous]));
  const ticks = kind === "line" ? balanceTicks(values) : axisTicks(values);
  return (
    <div className="zchart">
      {props.zoomable && <ZoomBar visible={visible} zoomed={zoomed} zoomable={zoomable} comparison={props.comparison}
        summarize={props.summarize} reset={() => setView(all)} />}
      <ZoomPlot {...props} comparison={props.comparison} visible={visible} ticks={ticks} zoomed={zoomed}
        zoom={zoomable ? (i, j) => setView([a + i, a + j]) : undefined} reset={() => setView(all)} />
    </div>
  );
}

/** A comparison's name inside a sentence: «Forrige periode» → «forrige periode». */
const inSentence = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** The range line over the plot: the months shown, what the app says they add up to, and «Vis alle» when zoomed. */
function ZoomBar({ visible, zoomed, zoomable, comparison, summarize, reset }: {
  visible: ChartPoint[]; zoomed: boolean; zoomable: boolean; comparison: string | null;
  summarize?: ((visible: ChartPoint[]) => RangeSummary) | undefined; reset: () => void;
}) {
  if (visible.length === 0) return null;
  const s = summarize?.(visible);
  const against = comparison && inSentence(comparison);
  const text = !s ? null : !s.flow
    ? `Fra ${kr(s.first)} til ${kr(s.last)} · ${signed(s.change.amount)} kr`
    : against
      ? `Sum ${kr(s.total)} · ${signed(s.change.amount)} kr mot ${against} (${percent(s.change.ratio)})`
      : `Sum ${kr(s.total)}`;
  return (
    <div className="zbar">
      <span className="strong lbl">{period(s?.from ?? visible[0]!.month, s?.to ?? visible[visible.length - 1]!.month)}</span>
      {text && <span className="muted num">{text}</span>}
      <span className="spacer" />
      {zoomed
        ? <button type="button" className="du-btn" onClick={reset}>Vis alle</button>
        : zoomable && <span className="zhint muted small">Dra over grafen for å zoome inn</span>}
    </div>
  );
}

type PlotProps = {
  title: string; kind: "bar" | "line"; visible: ChartPoint[]; ticks: number[]; selected?: string | undefined;
  onSelect: (month: string) => void; currentLabel: string; zoomed: boolean;
  zoom?: ((from: number, to: number) => void) | undefined; reset: () => void; comparison: string | null;
};

function ZoomPlot(p: PlotProps) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const g = geometry(p.visible.length, width, p.ticks);
  const drag = useDrag(g, p.zoom, () => setHover(null));
  const tipDomId = useId();
  const tip = drag.range || hover === null || hover >= g.n ? null : hover;
  const narrow = width > 0 && width < NARROW;
  return (
    <div ref={ref} className="zplot" onPointerDown={drag.down}>
      {width > 0 && (
        <svg width={width} height={H} aria-hidden="true">
          <Grid ticks={p.ticks} g={g} />
          <Marks kind={p.kind} visible={p.visible} g={g} hover={tip} selected={p.selected}
            prior={p.comparison !== null} />
          <XLabels visible={p.visible} g={g} selected={p.selected} />
          {drag.range && (
            <rect className="zsel" x={drag.range[0]} y={PAD.t} width={drag.range[1] - drag.range[0]} height={g.plotH} />
          )}
        </svg>
      )}
      <MonthButtons {...p} g={g} tipDomId={tipDomId} tip={tip} setHover={setHover} clickBlocked={drag.blocked} />
      {tip !== null && (
        <PointTip point={p.visible[tip]!} current={p.currentLabel} prior={p.comparison} id={tipDomId}
          style={narrow ? { position: "static", width: "auto", marginTop: 8 } : besideColumn(g, tip)} />
      )}
    </div>
  );
}

/** The tip beside the column, on the side with room, never over the month it describes. */
function besideColumn(g: Geometry, i: number): CSSProperties {
  const gap = g.band / 2 + 8;
  const x = g.x(i);
  const room = Math.max(0, g.width - TIP_W);
  return x > g.width / 2
    ? { top: PAD.t, right: Math.min(room, g.width - x + gap) }
    : { top: PAD.t, left: Math.min(room, x + gap) };
}

/** Mouse/pen drag over the plot selects a month range; touch keeps scrolling the page (DESIGN.md § Chart). */
function useDrag(g: Geometry, zoom: ((a: number, b: number) => void) | undefined, onZoom: () => void) {
  const [range, setRange] = useState<[number, number] | null>(null);
  const blocked = useRef(false);
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!zoom || e.pointerType === "touch" || e.button !== 0) return;
    const left = e.currentTarget.getBoundingClientRect().left;
    const x0 = e.clientX - left;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const x1 = ev.clientX - left;
      if (!moved && Math.abs(x1 - x0) <= DRAG_PX) return;
      moved = true;
      setRange([Math.max(PAD.l, Math.min(x0, x1)), Math.min(g.width - PAD.r, Math.max(x0, x1))]);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
      setRange(null);
    };
    const up = (ev: PointerEvent) => {
      stop();
      if (!moved) return;
      const x1 = ev.clientX - left;
      const i = g.index(Math.min(x0, x1));
      const j = g.index(Math.max(x0, x1));
      blocked.current = true;
      setTimeout(() => { blocked.current = false; }, 0);
      if (j > i) { onZoom(); zoom(i, j); }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
  };
  return { down, range, blocked };
}

function Grid({ ticks, g }: { ticks: number[]; g: Geometry }) {
  return (
    <g className="zgrid">
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={PAD.l} x2={g.width - PAD.r} y1={g.y(t)} y2={g.y(t)}
            className={t === 0 || i === 0 ? "base" : undefined} />
          <text x={PAD.l - 8} y={g.y(t)} dy="0.32em" textAnchor="end">{axis(t)}</text>
        </g>
      ))}
    </g>
  );
}

/** Highlight first, marks on top: a selected or hovered month never covers a bar or a line. */
function Marks({ kind, visible, g, hover, selected, prior }: {
  kind: "bar" | "line"; visible: ChartPoint[]; g: Geometry; hover: number | null; selected?: string | undefined; prior: boolean;
}) {
  const sel = visible.findIndex((q) => q.month === selected);
  const band = (i: number, cls: string) => (
    <rect key={cls} className={cls} x={g.x(i) - (g.band - 2) / 2} y={PAD.t} width={g.band - 2} height={g.plotH}
      rx={4} />
  );
  return (
    <>
      {sel >= 0 && band(sel, "zband sel")}
      {kind === "bar" && hover !== null && hover !== sel && band(hover, "zband")}
      {kind === "line" && hover !== null && (
        <line className="zcross" x1={g.x(hover)} x2={g.x(hover)} y1={PAD.t} y2={PAD.t + g.plotH} />
      )}
      {kind === "bar"
        ? <Bars visible={visible} g={g} prior={prior} />
        : <Lines visible={visible} g={g} hover={hover} sel={sel} prior={prior} />}
    </>
  );
}

/** The selected period as a filled bar; the year before as a mark across it (form, not colour). */
function Bars({ visible, g, prior }: { visible: ChartPoint[]; g: Geometry; prior: boolean }) {
  const z = g.y(0);
  const w = Math.max(6, Math.min(36, g.band * 0.56));
  return (
    <g>
      {visible.map((q, i) => {
        const top = Math.min(g.y(q.value), z);
        const h = Math.max(1, Math.abs(g.y(q.value) - z));
        const py = g.y(q.previous);
        return (
          <g key={q.month}>
            <rect className="zcur" x={g.x(i) - w / 2} y={top} width={w} height={h} rx={3} />
            {prior && <>
              <line className="zprior-halo" x1={g.x(i) - w / 2 - 4} x2={g.x(i) + w / 2 + 4} y1={py} y2={py} />
              <line className="zprior" x1={g.x(i) - w / 2 - 4} x2={g.x(i) + w / 2 + 4} y1={py} y2={py} />
            </>}
          </g>
        );
      })}
    </g>
  );
}

function Lines({ visible, g, hover, sel, prior }: {
  visible: ChartPoint[]; g: Geometry; hover: number | null; sel: number; prior: boolean;
}) {
  if (visible.length === 0) return null;
  const path = (f: (q: ChartPoint) => number) =>
    visible.map((q, i) => `${i ? "L" : "M"}${g.x(i)},${g.y(f(q))}`).join("");
  const cur = path((q) => q.value);
  const last = visible.length - 1;
  const dot = (i: number) => <circle key={i} className="zdot" cx={g.x(i)} cy={g.y(visible[i]!.value)} r={5} />;
  return (
    <g>
      {g.hasZero && <path className="zarea" d={`${cur}L${g.x(last)},${g.y(0)}L${g.x(0)},${g.y(0)}Z`} />}
      {prior && <path className="zline prior" d={path((q) => q.previous)} />}
      <path className="zline" d={cur} />
      {sel >= 0 && dot(sel)}
      {hover !== null && hover !== sel && dot(hover)}
      <text className="zend" x={g.x(last)} y={g.y(visible[last]!.value) - 10} textAnchor="end">
        {kr(visible[last]!.value)}
      </text>
    </g>
  );
}

/** Month labels that never collide: every month while there is room, otherwise every second or quarter. */
function XLabels({ visible, g, selected }: { visible: ChartPoint[]; g: Geometry; selected?: string | undefined }) {
  const long = visible.length > 13;
  const every = long ? Math.max(3, Math.ceil(40 / g.band / 3) * 3) : Math.ceil(36 / g.band);
  const text = (q: ChartPoint, i: number) => {
    // A month cut at a day says so under its bar when there is room (the tip, label and table always do).
    if (q.through && !long && g.band >= 56) return `${monthShort(q.month)} (t.o.m. ${Number(q.through.slice(8, 10))}.)`;
    if (q.month === selected) return monthShort(q.month);
    const m = Number(q.month.slice(5, 7));
    if (!long) return i % every === 0 ? monthShort(q.month) : "";
    if ((m - 1) % every !== 0) return "";
    return m === 1 ? q.month.slice(0, 4) : monthShort(q.month);
  };
  return (
    <g className="zx">
      {visible.map((q, i) => {
        const t = text(q, i);
        return t ? <text key={q.month} x={g.x(i)} y={H - 8} textAnchor="middle"
          className={q.month === selected ? "on" : undefined}>{t}</text> : null;
      })}
    </g>
  );
}

/** One button per month over the plot: click/↵ opens the drill-down, ← → move, hover/focus shows the tip. */
function MonthButtons(p: PlotProps & {
  g: Geometry; tipDomId: string; tip: number | null; setHover: (i: number | null) => void;
  clickBlocked: React.RefObject<boolean>;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const label = (q: ChartPoint) => {
    const own = `${monthName(q.month, q.through)}: ${kr(q.value)}`;
    if (p.comparison === null) return own;
    return `${own}, ${inSentence(p.comparison)} ${kr(q.previous)}, endring ${signed(q.change.amount)} kr ` +
      `(${percent(q.change.ratio)})`;
  };
  const key = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Escape" && p.tip === i) { p.setHover(null); e.preventDefault(); return; }
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
    if (next >= 0 && next < p.g.n) buttons.current[next]?.focus();
  };
  return (
    <div className="zcols" role="group" aria-label={p.title} onMouseLeave={() => p.setHover(null)}
      style={{ left: PAD.l, right: PAD.r, top: PAD.t, height: p.g.plotH,
        gridTemplateColumns: `repeat(${Math.max(1, p.g.n)},minmax(0,1fr))` }}>
      {p.visible.map((q, i) => (
        <button key={q.month} type="button" className="zcol" ref={(el) => { buttons.current[i] = el; }}
          aria-label={label(q)} aria-pressed={q.month === p.selected}
          aria-describedby={p.tip === i ? p.tipDomId : undefined}
          onClick={() => { if (!p.clickBlocked.current) p.onSelect(q.month); }}
          onMouseEnter={() => p.setHover(i)} onFocus={() => p.setHover(i)}
          onBlur={() => p.setHover(null)} onKeyDown={(e) => key(i, e)} />
      ))}
    </div>
  );
}

