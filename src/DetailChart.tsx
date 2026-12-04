"use client";
// `DetailChart` (DESIGN.md § Chart): a KPI's development over time on CSS-positioned lines. The axis comes from
// `axisTicks` over the plotted values.
import { useRef } from "react";
import { axis, kr, monthLong, monthShort, ratio } from "./format";
import { axisTicks } from "./ticks";
import type { DetailPoint } from "./types";

/**
 * A KPI card's development over time (`/nokkeltall/<key>`): the metric, the year before and, for working capital
 * and LG1–3, the unadjusted line, with the selected period shaded. Values are read from the table under it.
 * When `onSelect` is set, each month is a button (← → / ↵) that opens the same drill-down as the table row.
 */
export function DetailChart({ title, points, unit, unadjusted = false, onSelect }: {
  title: string; points: DetailPoint[]; unit: "kr" | "ratio"; unadjusted?: boolean;
  onSelect?: (month: string) => void;
}) {
  const plotted = points.flatMap((p) => [p.value, p.previous, ...(unadjusted ? [p.unadjusted] : [])]);
  const ticks = axisTicks(plotted.filter((v): v is number => v !== null));
  const max = ticks.at(-1) ?? 1;
  const min = ticks[0] ?? 0;
  const span = max - min || 1;
  const y = (v: number) => ((max - v) / span) * 100;
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const path = (f: (p: DetailPoint) => number | null) => {
    let d = "";
    let pen = false;
    points.forEach((p, i) => {
      const v = f(p);
      if (v === null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i)},${y(v)} `;
      pen = true;
    });
    return d.trim();
  };
  const cols = { gridTemplateColumns: `repeat(${points.length},minmax(0,1fr))` };
  const shown = (m: string) => points.length <= 13 || Number(m.slice(5, 7)) % 3 === 1;
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number, key: string) => {
    const next = key === "ArrowRight" ? i + 1 : key === "ArrowLeft" ? i - 1 : -1;
    if (next >= 0 && next < points.length) buttons.current[next]?.focus();
  };
  const fmt = (v: number | null) => (v === null ? "—" : unit === "kr" ? kr(v) : ratio(v));
  const label = (p: DetailPoint) => `${monthLong(p.month)}: ${fmt(p.value)}, året før ${fmt(p.previous)}`;
  const interactive = Boolean(onSelect);
  return (
    <div className="chart" role={interactive ? "group" : "img"}
      aria-label={interactive ? title : `${title}: graf, verdiene står i tabellen under`}>
      <div className="yax" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} style={{ bottom: `${100 - y(t)}%` }}>{unit === "kr" ? axis(t) : ratio(t)}</span>
        ))}
      </div>
      <div className="lplot">
        <div className="bars" style={cols} aria-hidden="true">
          {points.map((p) => (
            <span key={p.month} style={p.inPeriod ? { background: "var(--chart-select)" } : undefined} />
          ))}
        </div>
        {ticks.map((t) => <div key={t} className={t === 0 ? "gl zero" : "gl"} style={{ top: `${y(t)}%` }} />)}
        <svg className="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
          style={interactive ? { pointerEvents: "none" } : undefined}>
          <path d={path((p) => p.previous)} fill="none" stroke="var(--series-prior-line)" strokeWidth={1.5}
            vectorEffect="non-scaling-stroke" />
          {unadjusted && <path d={path((p) => p.unadjusted)} fill="none" stroke="var(--ink-muted)" strokeWidth={1.5}
            strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
          <path d={path((p) => p.value)} fill="none" stroke="var(--series-current)" strokeWidth={2}
            vectorEffect="non-scaling-stroke" />
        </svg>
        {interactive && (
          <div className="bars" style={cols}>
            {points.map((p, i) => (
              <button key={p.month} type="button" ref={(el) => { buttons.current[i] = el; }}
                className="col" aria-label={label(p)} title={label(p)}
                onClick={() => onSelect!(p.month)} onKeyDown={(e) => move(i, e.key)}
                style={{ padding: 0 }} />
            ))}
          </div>
        )}
      </div>
      <div className="xax" style={cols} aria-hidden="true">
        {points.map((p) => (
          <span key={p.month}>
            {shown(p.month) ? (p.month.endsWith("-01") ? p.month.slice(0, 4) : monthShort(p.month)) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
