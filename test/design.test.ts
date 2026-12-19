// Mechanical checks for the rules the components keep (DESIGN.md of regnskapsanalyse is the source; ADR 0001).
// Ported from regnskapsanalyse test/design.test.ts and run on the package source. Failures read «file:line».
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { designInvariants } from "../src/invariants";

const read = (f: string) => readFileSync(f, "utf8");
const src = readdirSync("src").filter((f) => /\.tsx?$/.test(f)).map((f) => join("src", f));
const components = src.filter((f) => /\.tsx$/.test(f));
const css = read("styles/data-ui.css");

function hits(file: string, text: string, re: RegExp): string[] {
  return text.split("\n")
    .flatMap((line, i) => (re.test(line) ? [`${file}:${i + 1}: ${line.trim().slice(0, 120)}`] : []));
}

describe("components compute no business numbers (ADR 0001)", () => {
  it("no component adds up or picks extremes of figures", () => {
    const offenders = components.flatMap((f) => hits(f, read(f), /\.reduce\(|Math\.(max|min)\(\.\.\./));
    expect(offenders).toEqual([]);
  });

  it("the sum comes from the `summarize` prop: Chart calls it and imports nothing from an app", () => {
    const chart = read("src/Chart.tsx");
    expect(chart).toMatch(/summarize\?: \(?\(visible: ChartPoint\[\]\) => RangeSummary/);
    expect(chart).toMatch(/summarize\?\.\(visible\)/);
    expect(hits("src/Chart.tsx", chart, /rangeSummary\(/)).toEqual([]);
    for (const f of src) expect(hits(f, read(f), /from\s+["'](@\/|\.\.\/)/)).toEqual([]);
  });

  it("Chip takes `direction` as given: the tone never comes from comparing figures", () => {
    const chip = read("src/Chip.tsx");
    expect(chip).toMatch(/className=\{`chip \$\{change\.direction\}`\}/);
    expect(hits("src/Chip.tsx", chip, /direction\s*=[^=>]/)).toEqual([]);
    expect(hits("src/KpiField.tsx", read("src/KpiField.tsx"), /direction|\.amount/)).toEqual([]);
  });

  it("the arrow and the sign always show, whatever the tone", () => {
    const chip = read("src/Chip.tsx");
    expect(chip).toMatch(/signed\(change\.amount\)/);
    expect(chip).toMatch(/<Icon name=\{arrow\(change\.amount\)\} \/>[\s\S]{0,80}\{amount\}/);
  });

  it("the package imports no table and no other package than react", () => {
    const imports = src.flatMap((f) => [...read(f).matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]));
    const external = imports.filter((m) => !m.startsWith("."));
    expect([...new Set(external)].sort()).toEqual(["react"]);
    expect(src.some((f) => /Table\.tsx$/.test(f))).toBe(false);
  });
});

describe("ListChart draws what it is given (AR-1167)", () => {
  const list = read("src/ListChart.tsx");
  it("shows the app's `total` and never makes one: no total assigned, no sort, no fold", () => {
    expect(list).toMatch(/format\(q\.total\)/);
    expect(list).toMatch(/format\(point\.total\)/);
    expect(hits("src/ListChart.tsx", list, /\btotal\s*(\+?=[^=>]|:\s*[^;,}]*\+)|\.sort\(|\.toSorted\(|["'`]Andre["'`]/))
      .toEqual([]);
  });
  it("its only running arithmetic is the stack geometry in `stack()`", () => {
    const outside = list.replace(/function stack\([\s\S]*?\n\}\n/, "");
    expect(hits("src/ListChart.tsx", outside, /\b(up|down|sum|acc)\s*(\+=|=\s*\w+\s*\+)/)).toEqual([]);
  });
});

describe("chart rules", () => {
  it("a highlighted month never hides a series: highlight before the marks (§ Grafer)", () => {
    const chart = read("src/Chart.tsx");
    const marks = chart.slice(chart.indexOf("function Marks("), chart.indexOf("function Bars("));
    expect(marks).toContain("zband");
    expect(marks.indexOf("zband")).toBeLessThan(marks.indexOf("<Bars"));
    expect(marks.indexOf("zcross")).toBeLessThan(marks.indexOf("<Lines"));
    expect(css).toMatch(/\.lplot svg\.line\s*\{[^}]*z-index:\s*1[^}]*pointer-events:\s*none/);
  });

  it("drag-zoom never starts on touch (§ Chart)", () => {
    expect(read("src/Chart.tsx")).toMatch(/pointerType === "touch"/);
  });

  it("only chart-table.tsx touches window in render-reachable code (inside effects and handlers)", () => {
    const stripEffects = (f: string) => read(f).replace(/useEffect\(\(\) => \{[\s\S]*?\n {2}\}, \[[^\]]*\]\);/g, "");
    const offenders = ["src/Chart.tsx", "src/YearChart.tsx", "src/DetailChart.tsx"]
      .flatMap((f) => hits(f, stripEffects(f), /\b(document|localStorage)\./));
    expect(offenders).toEqual([]);
  });
});

describe("field rules", () => {
  it("KPI hover is gated to @media (hover: hover); phone stacks period under label (§ KpiField, § Layout)", () => {
    expect(css.match(/\.kpi:hover/g) ?? []).toHaveLength(1);
    expect(css).toMatch(/@media\s*\(\s*hover\s*:\s*hover\s*\)\s*\{\s*\.kpi:hover/);
    const phone = (css.match(/@media\s*\(\s*max-width\s*:\s*640px\s*\)\s*\{[\s\S]*?\n\}/g) ?? []).join("\n");
    expect(phone).toMatch(/\.kpis\s*\{[^}]*grid-template-columns\s*:\s*1fr/);
    expect(phone).toMatch(/\.kpi-top\s*\{[^}]*flex-direction\s*:\s*column/);
  });

  it("a field's change is a Chip: the field draws no change line of its own", () => {
    const field = read("src/KpiField.tsx");
    expect(field).toMatch(/<Chip \{\.\.\.chip\} \/>/);
    expect(hits("src/KpiField.tsx", field, /className=\{?["'`](chip|delta)\b/)).toEqual([]);
    expect(hits("styles/data-ui.css", css, /\.delta\b/)).toEqual([]);
  });
});

// The seven shared design rules (ADR 0001 § Shared invariants) on this package's own components and stylesheet.
// The allow list is the package itself: the files that implement the charts and the chip the rules tell others to use.
designInvariants({
  ui: src,
  css: "styles/data-ui.css",
  format: "src/format.ts",
  allow: {
    charts: ["src/Chart.tsx", "src/ListChart.tsx", "src/YearChart.tsx", "src/DetailChart.tsx", "src/Sparkline.tsx"],
    "change-chip": ["src/Chip.tsx", "styles/data-ui.css"],
  },
});
