"use client";
// `YearChart` («År over år», DESIGN.md § Chart, several years): one series per calendar year. Values arrive computed;
// the axis comes from `axisTicks`. «Vis som tabell» is the app's `renderTable`, not an import of a table.
import { useId, useRef, useState, type ReactNode } from "react";
import { axis, kr, monthLong, monthShort } from "./format";
import { tipStyle, monthTitle } from "./tip";
import { axisTicks } from "./ticks";
import type { YearSeries } from "./types";
import { yearForm } from "./year-form";
import { useChartTable } from "./chart-table";

const MONTH_KEYS = Array.from({ length: 12 }, (_, i) => `2000-${String(i + 1).padStart(2, "0")}`);
const monthKey = (year: number, m: number) => `${year}-${String(m + 1).padStart(2, "0")}`;

type YearTip = { key: string; title: string; rows: { form: string; label: string; value: number }[]; index: number };

function YearTipView({ tip, id, n }: { tip: YearTip; id: string; n: number }) {
  return (
    <div className="tip" role="tooltip" id={id} style={tipStyle(tip.index, n)}>
      <div className="strong" style={{ fontWeight: 600, marginBottom: 6 }}>{tip.title}</div>
      {tip.rows.map((r) => (
        <div className="tip-row" key={r.label}>
          <span className="k"><i className={`sw ${r.form}`} aria-hidden="true" />{r.label}</span>
          <span className="num strong">{kr(r.value)}</span>
        </div>
      ))}
      <div className="tip-foot"><span className="kbd">↵</span>Se posteringer</div>
    </div>
  );
}

/**
 * «År over år» (DESIGN.md § Chart, several years): January–December on the x axis, one series per calendar year.
 * Bars: one button per year and month that opens the drill-down for that month. Line: running totals, one button per
 * month that opens the newest year's month. Values arrive computed by the app.
 */
export function YearChart({ title, kind, years, selected, onSelect, tableId, renderTable }: {
  title: string;
  kind: "bar" | "line";
  years: YearSeries[];
  selected?: string | undefined;
  onSelect: (month: string) => void;
  tableId?: string;
  /** The app's table for the same series, shown when `?tabell=<tableId>` is set. */
  renderTable?: (t: YearChartTableProps) => ReactNode;
}) {
  const asTable = useChartTable(tableId ?? "")[0];
  if (tableId && asTable && renderTable) return <>{renderTable({ title, years, selected, onSelect })}</>;
  const ticks = axisTicks(years.flatMap((y) => y.values.filter((v): v is number => v !== null)));
  return (
    <YearChartPlot title={title} kind={kind} years={years} ticks={ticks} selected={selected} onSelect={onSelect} />
  );
}

/** What `renderTable` gets from a year chart. */
export type YearChartTableProps = {
  title: string; years: YearSeries[]; selected?: string | undefined; onSelect: (month: string) => void;
};

function YearChartPlot({ title, kind, years, ticks, selected, onSelect }: {
  title: string; kind: "bar" | "line"; years: YearSeries[]; ticks: number[]; selected?: string | undefined;
  onSelect: (month: string) => void;
}) {
  const max = ticks.at(-1) ?? 1;
  const min = ticks[0] ?? 0;
  const span = max - min || 1;
  const top = (v: number) => ((max - v) / span) * 100;
  const zero = top(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [tip, setTip] = useState<YearTip | null>(null);
  const tipDomId = useId();
  const n = years.length;
  const newest = years.at(-1);
  const cols = { gridTemplateColumns: "repeat(12,minmax(0,1fr))" };
  const x = (m: number) => ((m + 0.5) / 12) * 100;

  const move = (i: number, key: string, count: number) => {
    const next = key === "ArrowRight" ? i + 1 : key === "ArrowLeft" ? i - 1 : -1;
    if (next >= 0 && next < count) buttons.current[next]?.focus();
  };
  const unit = kind === "line" ? "hittil i året" : "";
  const point = (y: YearSeries, m: number) => {
    const v = y.values[m];
    if (v === null || v === undefined) return null;
    const to = m + 1 === y.through && y.partial ? " (hittil)" : "";
    return `${monthLong(monthKey(y.year, m))}${to}: ${kr(v)}${unit ? ` ${unit}` : ""}`;
  };
  const lineTip = (m: number): YearTip => {
    const name = monthLong(MONTH_KEYS[m]!).replace(/ \d+$/, "");
    return {
      key: `m-${m}`,
      title: name.charAt(0).toUpperCase() + name.slice(1),
      index: m,
      rows: years.flatMap((y, yi) => {
        const v = y.values[m];
        if (v === null || v === undefined) return [];
        return [{ form: yearForm(yi, n), label: String(y.year), value: v }];
      }),
    };
  };
  const barTip = (y: YearSeries, yi: number, m: number): YearTip => ({
    key: `${y.year}-${m}`,
    title: monthTitle(monthKey(y.year, m)),
    index: m,
    rows: [{ form: yearForm(yi, n), label: String(y.year), value: y.values[m]! }],
  });

  // Bars: every (year, month) with a value is a button, in reading order (month, then year).
  const bars = MONTH_KEYS.flatMap((_, m) => years.map((y, yi) => ({ y, yi, m })))
    .filter(({ y, m }) => y.values[m] !== null);
  const width = `${Math.min(26, 80 / Math.max(1, n))}%`;
  const tipKey = tip?.key;

  return (
    <div className="chart" role="group" aria-label={title}>
      <div className="yax" aria-hidden="true">
        {ticks.map((t) => <span key={t} style={{ bottom: `${100 - top(t)}%` }}>{axis(t)}</span>)}
      </div>
      <div className={kind === "bar" ? `plot${min < 0 ? " has-neg" : ""}` : "lplot"}
        onMouseLeave={() => setTip(null)}>
        {ticks.map((t) => <div key={t} className={t === 0 ? "gl zero" : "gl"} style={{ top: `${top(t)}%` }} />)}
        {kind === "line" && (
          <svg className="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {years.map((y, yi) => {
              const form = yearForm(yi, n);
              const pts = y.values.map((v, m) => (v === null ? null : `${x(m)},${top(v)}`)).filter(Boolean).join(" ");
              return (
                <polyline key={y.year} points={pts} fill="none"
                  stroke={form === "cur" ? "var(--series-current)" : "var(--series-prior-line)"}
                  strokeWidth={form === "cur" ? 2 : 1.5} strokeDasharray={form === "old" ? "4 3" : undefined}
                  vectorEffect="non-scaling-stroke" />
              );
            })}
          </svg>
        )}
        {kind === "line" ? (
          <div className="bars" style={cols}>
            {MONTH_KEYS.map((_, m) => {
              const target = newest && newest.values[m] !== null ? monthKey(newest.year, m) : null;
              const label = years.map((y) => point(y, m)).filter(Boolean).join(", ");
              const t = lineTip(m);
              return (
                <button key={m} type="button" ref={(el) => { buttons.current[m] = el; }} disabled={!target}
                  className={target && target === selected ? "col sel" : "col"} aria-label={label || undefined}
                  aria-describedby={tipKey === t.key ? tipDomId : undefined}
                  onClick={() => target && onSelect(target)}
                  onMouseEnter={() => target && setTip(t)} onFocus={() => target && setTip(t)}
                  onBlur={() => setTip((cur) => (cur?.key === t.key ? null : cur))}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && tipKey === t.key) { setTip(null); e.preventDefault(); return; }
                    move(m, e.key, 12);
                  }}
                  style={{ padding: 0 }}>
                  {target && newest && (
                    <span className="endpt" style={{ left: "50%", top: `${top(newest.values[m]!)}%`,
                      position: "absolute", width: 7, height: 7, margin: "-3.5px 0 0 -3.5px" }} />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bars yoy" style={cols}>
            {MONTH_KEYS.map((_, m) => (
              <div key={m} className={years.some((y) => monthKey(y.year, m) === selected) ? "col sel" : "col"}>
                {years.map((y, yi) => {
                  const v = y.values[m];
                  if (v === null || v === undefined) return null;
                  const i = bars.findIndex((b) => b.yi === yi && b.m === m);
                  const yv = top(v);
                  const label = point(y, m)!;
                  const left = `${10 + (yi * 80) / Math.max(1, n)}%`;
                  const t = barTip(y, yi, m);
                  return (
                    <button key={y.year} type="button" className="ybar" ref={(el) => { buttons.current[i] = el; }}
                      aria-label={label} aria-describedby={tipKey === t.key ? tipDomId : undefined}
                      aria-pressed={monthKey(y.year, m) === selected}
                      onClick={() => onSelect(monthKey(y.year, m))}
                      onMouseEnter={() => setTip(t)} onFocus={() => setTip(t)}
                      onBlur={() => setTip((cur) => (cur?.key === t.key ? null : cur))}
                      onKeyDown={(e) => {
                        if (e.key === "Escape" && tipKey === t.key) { setTip(null); e.preventDefault(); return; }
                        move(i, e.key, bars.length);
                      }}
                      style={{ left, width, top: `${Math.min(yv, zero)}%`, height: `max(1px, ${Math.abs(yv - zero)}%)` }}>
                      <span className={`bar abs ${yearForm(yi, n)}${v < 0 ? " neg" : ""}`} aria-hidden="true"
                        style={{ left: 0, right: 0, top: 0, bottom: 0, maxWidth: "none" }} />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {tip && tip.rows.length > 0 && <YearTipView tip={tip} id={tipDomId} n={12} />}
      </div>
      <div className="xax" style={cols} aria-hidden="true">
        {MONTH_KEYS.map((k) => <span key={k}>{monthShort(k)}</span>)}
      </div>
    </div>
  );
}
