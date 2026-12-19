// Demo page: every variant of every component, in light and dark. `npm run demo` serves it.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Chart, ChartTableToggle, Chip, DetailChart, DetailLegend, KpiField, Legend, ListChart, ListLegend, Sparkline, Treemap,
  YearChart, YearLegend, type ChartTableProps, type ListChartTableProps,
} from "../src";
import { kr, percent, signed } from "../src/format";
import { monthName } from "../src/tip";
import "../styles/data-ui.css";
import "./tokens.css";
import {
  bankPoints, byOrdning, change, cumulativeYears, detail, direction, kronerByLokallag, listSeries, perMonth, revenuePoints,
  resultPoints, summarizer, tiles, years,
} from "./data";

/** The app's own table, handed to `Chart` as `renderTable` (the package imports no table). */
function DemoTable({ points, selected, currentLabel, priorLabel }: ChartTableProps) {
  return (
    <table className="demo-table">
      <thead><tr><th>Måned</th><th>{currentLabel}</th><th>{priorLabel}</th><th>Endring</th></tr></thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.month} aria-selected={p.month === selected}>
            <td>{monthName(p.month, p.through)}</td><td>{kr(p.value)}</td><td>{kr(p.previous)}</td>
            <td>{signed(p.change.amount)} ({percent(p.change.ratio)})</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const revenueChange = change(revenuePoints[11].value, revenuePoints[11].previous);
const resultChange = change(resultPoints[11].value, resultPoints[11].previous);
const bankChange = change(bankPoints[11].value, bankPoints[11].previous);
const costChange = change(kr_(310_000), kr_(260_000));
function kr_(n: number) { return n * 100; }

function Fields() {
  const against = "året før";
  return (
    <div className="kpis">
      <KpiField label="Omsetning" when="des. 2026" value={kr(revenuePoints[11].value)} size="wide"
        ariaLabel="Omsetning, desember 2026" sparkline={{ values: revenuePoints.map((p) => p.value), kind: "bar" }}
        chip={{ change: { ...revenueChange, direction: direction(revenueChange, true) }, compare: against }}
        week={{ text: "+12 000 kr uke", title: "Endring siste uke" }} onOpen={() => {}} />
      <KpiField label="Kostnader" when="des. 2026" value={kr(kr_(310_000))} ariaLabel="Kostnader, desember 2026"
        chip={{ change: { ...costChange, direction: direction(costChange, false) }, compare: against }} onOpen={() => {}} />
      <KpiField label="Resultat" when="des. 2026" value={kr(resultPoints[11].value)} ariaLabel="Resultat"
        sparkline={{ values: resultPoints.map((p) => p.value), kind: "bar" }}
        chip={{ change: { ...resultChange, direction: direction(resultChange, true) }, compare: against }}
        onOpen={() => {}} />
      <KpiField label="Bank" when="Per 31.12.2026" value={kr(bankPoints[11].value)} ariaLabel="Bank" href="#bank"
        sparkline={{ values: bankPoints.map((p) => p.value), kind: "line" }}
        chip={{ change: { ...bankChange, direction: "neutral" }, compare: against }}
        sub="ujustert 9 100 000 kr" />
      <KpiField label="Kundefordringer" when="Per 30.11.2026" value={kr(kr_(410_000))} ariaLabel="Kundefordringer"
        chip={{ change: { amount: 0, ratio: 0, direction: "neutral" }, compare: null }}
        badge={{ text: "2 forfalt", tone: "warn" }} onOpen={() => {}} />
      <KpiField label="Likviditetsgrad 1" when="Per 30.11.2026" value="1,42" ariaLabel="LG1" href="#lg1"
        chip={{ change: { amount: 0.12, ratio: null, direction: "good" }, compare: against }}
        badge={{ text: "God", tone: "ok" }} size="hero" />
    </div>
  );
}

function Charts() {
  const [selected, setSelected] = useState("2026-10");
  return (
    <>
      <section>
        <h2>Chart, bar (zoom, summarize from the app, show as table)</h2>
        <div className="row"><Legend /><ChartTableToggle id="demo-rev" /></div>
        <Chart title="Omsetning" kind="bar" points={revenuePoints} selected={selected} onSelect={setSelected}
          summarize={summarizer(true)} tableId="demo-rev" renderTable={(t) => <DemoTable {...t} />} />
      </section>
      <section>
        <h2>Chart, bar with negative months, no zoom</h2>
        <div className="row"><Legend /></div>
        <Chart title="Resultat" kind="bar" points={resultPoints} selected={selected} onSelect={setSelected} zoom={false} />
      </section>
      <section>
        <h2>Chart, line (balance)</h2>
        <div className="row"><Legend line /></div>
        <Chart title="Bank" kind="line" points={bankPoints} selected={selected} onSelect={setSelected}
          summarize={summarizer(false)} />
      </section>
      <section>
        <h2>Chart, no comparison and no summarize (months only)</h2>
        <Chart title="Omsetning uten sammenligning" kind="bar" points={revenuePoints} onSelect={setSelected}
          priorLabel={null} />
      </section>
    </>
  );
}

const count = (n: number) => `${n} ${n === 1 ? "søknad" : "søknader"}`;

/** The app's table for a ListChart, handed over as `renderTable`. */
function ListTable({ points, series, format, selected }: ListChartTableProps) {
  return (
    <table className="demo-table">
      <thead><tr><th>Gruppe</th>{series.map((s) => <th key={s}>{s}</th>)}<th>Totalt</th></tr></thead>
      <tbody>
        {points.map((p) => (
          <tr key={p.key} aria-selected={p.key === selected}>
            <td>{p.label}</td>{series.map((s) => <td key={s}>{format(p.values[s] ?? 0)}</td>)}<td>{format(p.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ListCharts() {
  const [selected, setSelected] = useState<string | undefined>("musiker");
  const [lag, setLag] = useState<string | undefined>();
  const toggle = (set: (k: string | undefined) => void, cur: string | undefined) => (key: string) =>
    set(cur === key ? undefined : key);
  return (
    <div className="list-demo">
      <section>
        <h2>ListChart, stacked bars per ordning («Andre» folded by the app, show as table)</h2>
        <div className="row"><ListLegend series={listSeries} /><ChartTableToggle id="demo-list" /></div>
        <ListChart title="Søknader per ordning" points={byOrdning} series={listSeries} kind="bars" unit="count"
          format={count} selected={selected} onSelect={toggle(setSelected, selected)} tableId="demo-list"
          renderTable={(t) => <ListTable {...t} />} />
      </section>
      <section>
        <h2>ListChart, kroner per lokallag (one series, sums from the app's SQL)</h2>
        <ListChart title="Tildelt per lokallag" points={kronerByLokallag} series={["Tildelt"]} kind="bars" unit="kr"
          format={kr} selected={lag} onSelect={toggle(setLag, lag)} />
      </section>
      <section>
        <h2>ListChart, line per month</h2>
        <div className="row"><ListLegend series={listSeries} line /></div>
        <ListChart title="Søknader per måned" points={perMonth} series={listSeries} kind="line" unit="count"
          format={count} onSelect={() => {}} />
      </section>
    </div>
  );
}

function MoreCharts() {
  const [, setSelected] = useState("");
  return (
    <>
      <section>
        <h2>YearChart, bars</h2>
        <div className="row"><YearLegend years={years} /></div>
        <YearChart title="År over år" kind="bar" years={years} onSelect={setSelected} />
      </section>
      <section>
        <h2>YearChart, running totals</h2>
        <div className="row"><YearLegend years={cumulativeYears} line /></div>
        <YearChart title="Hittil i året" kind="line" years={cumulativeYears} onSelect={setSelected} />
      </section>
      <section>
        <h2>DetailChart (adjusted, unadjusted, last year, period shaded)</h2>
        <div className="row"><DetailLegend title="Bank" compare period="jul.–des. 2026" /></div>
        <DetailChart title="Bank" points={detail} unit="kr" unadjusted onSelect={setSelected} />
      </section>
      <section>
        <h2>Treemap</h2>
        <Treemap tiles={tiles} width={100} shape="wide" />
        <Treemap tiles={tiles} width={100} shape="square" />
      </section>
    </>
  );
}

function Chips() {
  const c = (amount: number, direction: "good" | "bad" | "neutral") => ({ amount, ratio: amount / 1_000_000, direction });
  return (
    <section>
      <h2>Chip and Sparkline</h2>
      <div className="row">
        <Chip change={c(4_420_000, "good")} compare="året før" />
        <Chip change={c(-840_000, "bad")} compare="året før" />
        <Chip change={c(-840_000, "good")} compare="året før" />
        <Chip change={c(0, "neutral")} compare="året før" />
        <Chip change={{ amount: 0.12, ratio: null, direction: "good" }} compare="året før" unit="ratio" />
        <Chip change={c(0, "neutral")} compare={null} />
      </div>
      <div className="row">
        <Sparkline values={[3, 5, 2, 8, 6, 9]} kind="bar" />
        <Sparkline values={[3, 5, 4, 8, 7, 9]} kind="line" />
      </div>
    </section>
  );
}

function Showcase({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className="theme" data-theme={theme}>
      <h1>@nettsmed/data-ui, {theme === "light" ? "lyst" : "mørkt"}</h1>
      <section><h2>KpiField</h2><Fields /></section>
      <Chips />
      <ListCharts />
      <Charts />
      <MoreCharts />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div className="themes"><Showcase theme="light" /><Showcase theme="dark" /></div>,
);
