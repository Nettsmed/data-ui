// Legends in each chart's own series form (DESIGN.md § Chart): the comparison is a mark or line, not only a colour.
import { seriesClass } from "./ListChart";
import type { YearSeries } from "./types";
import { yearForm } from "./year-form";

/** The legend for a chart with a comparison series (form, not only colour): the year before is a mark/line. */
export function Legend({ line, current = "Valgt periode", prior = "Året før" }: {
  line?: boolean; current?: string; prior?: string | null;
}) {
  return (
    <span className="legend" aria-hidden="true">
      <span><i className="sw cur" style={line ? { height: 2, borderRadius: 0 } : undefined} />{current}</span>
      {prior && <span><i className={line ? "sw tick thin" : "sw tick"} />{prior}</span>}
    </span>
  );
}

/** The legend for a year chart: one entry per year, in the series' own form. */
export function YearLegend({ years, line }: { years: YearSeries[]; line?: boolean }) {
  const n = years.length;
  return (
    <span className="legend" aria-hidden="true">
      {years.map((y, i) => {
        const form = yearForm(i, n);
        const style = !line ? undefined
          : form === "cur" ? { height: 2, borderRadius: 0 }
          : { height: 0, border: 0, borderTop: `1.5px ${form === "old" ? "dashed" : "solid"} var(--series-prior-line)`,
            background: "none" };
        return (
          <span key={y.year}>
            <i className={`sw ${form}`} style={style} />{y.year}{y.partial ? " hittil" : ""}
          </span>
        );
      })}
    </span>
  );
}

/** The legend for `DetailChart`, in the series' own form. */
export function DetailLegend({ title, compare, period }: { title: string; compare: boolean; period: string }) {
  return (
    <span className="legend" aria-hidden="true">
      <span><i className="sw cur" style={{ height: 2, borderRadius: 0 }} />{compare ? "Justert" : title}</span>
      {compare && (
        <span><i className="sw" style={{ height: 0, borderTop: "1.5px dashed var(--ink-muted)" }} />Ujustert</span>
      )}
      <span>
        <i className="sw" style={{ height: 0, borderTop: "1.5px solid var(--series-prior-line)" }} />Året før
      </span>
      <span><i className="sw" style={{ background: "var(--chart-select)" }} />{period}</span>
    </span>
  );
}

/** The legend for `ListChart`: one swatch per colour series, in the chart's stack order (a line for `kind="line"`). */
export function ListLegend({ series, line }: { series: string[]; line?: boolean }) {
  return (
    <span className="legend" aria-hidden="true">
      {series.map((name, i) => (
        <span key={name}><i className={`sw lsw ${seriesClass(i)}${line ? " line" : ""}`} />{name}</span>
      ))}
    </span>
  );
}
