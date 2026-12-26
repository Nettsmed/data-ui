// ListChart (AR-1167): draws the figures it is given. Points are fixed, as an app would hand them over.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ListChart, ListLegend, bucketLabel, type ListPoint } from "../src";
import { countTicks } from "../src/ticks";

const series = ["Innvilget", "Avslått"];
const format = (n: number) => `${n} søknader`;
// Totals are the app's. «Andre» is folded by the app; «Tom» has no rows. Ola's total deliberately differs from the
// sum of its values: the chart must show what it was given, never add the values up itself.
const points: ListPoint[] = [
  { key: "frifond", label: "Frifond", values: { Innvilget: 12, Avslått: 3 }, total: 15 },
  { key: "musiker", label: "Musikerstøtte", values: { Innvilget: 4, Avslått: 1 }, total: 5 },
  { key: "ola", label: "Ola", values: { Innvilget: 2, Avslått: 2 }, total: 7 },
  { key: "andre", label: "Andre", values: { Innvilget: 6 }, total: 6, folded: true },
  { key: "tom", label: "Tom", values: {}, total: 0, empty: true },
];

beforeAll(() => {
  class RO {
    constructor(private cb: (e: { contentRect: { width: number } }[]) => void) {}
    observe() { this.cb([{ contentRect: { width: 900 } }]); }
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", RO);
});
afterEach(cleanup);

describe("ListChart, bars", () => {
  it("labels each bar with its `total`, as given", () => {
    const { container } = render(<ListChart title="Søknader" points={points} series={series} kind="bars" unit="count"
      format={format} onSelect={() => {}} />);
    const bars = [...container.querySelectorAll(".lbar")];
    expect(bars).toHaveLength(4); // the empty bucket draws no bar
    const drawn = points.filter((p) => !p.empty);
    bars.forEach((bar, i) => {
      expect(bar.querySelector(".ltotal")?.textContent).toBe(format(drawn[i]!.total));
    });
    expect(container.querySelector(".lbar.folded .ltotal")?.textContent).toBe("6 søknader");
  });

  it("names each bucket button with its total and series, and passes the pressed key and label to onSelect", () => {
    const onSelect = vi.fn();
    render(<ListChart title="Søknader" points={points} series={series} kind="bars" unit="count" format={format}
      onSelect={onSelect} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(points.length);
    points.forEach((p, i) => expect(buttons[i]!.getAttribute("aria-label")).toBe(bucketLabel(p, series, format)));
    expect(buttons[0]!.getAttribute("aria-label")).toBe("Frifond: 15 søknader, Innvilget 12 søknader, Avslått 3 søknader");
    fireEvent.click(screen.getByRole("button", { name: /^Musikerstøtte:/ }));
    expect(onSelect).toHaveBeenCalledWith("musiker", "Musikerstøtte");
    fireEvent.click(screen.getByRole("button", { name: /^Andre:/ }));
    expect(onSelect).toHaveBeenLastCalledWith("andre", "Andre");
  });

  it("marks the selected bucket (aria-pressed, the --chart-select band) and moves focus with ← →", () => {
    const { container } = render(<ListChart title="Søknader" points={points} series={series} kind="bars"
      unit="count" format={format} selected="musiker" onSelect={() => {}} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true", "false", "false", "false"]);
    expect(container.querySelectorAll(".zband.sel")).toHaveLength(1);
    buttons[1]!.focus();
    fireEvent.keyDown(buttons[1]!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[2]);
    expect(screen.getByRole("tooltip").textContent).toContain("Totalt7 søknader");
  });

  it("draws one segment per non-zero series value, in the series' colour class", () => {
    const { container } = render(<ListChart title="Søknader" points={points} series={series} kind="bars"
      unit="count" format={format} />);
    const first = container.querySelector(".lbar")!;
    expect([...first.querySelectorAll(".lseg")].map((r) => r.getAttribute("class"))).toEqual(["lseg ls0", "lseg ls1"]);
    expect(container.querySelectorAll(".lbar.folded .lseg")).toHaveLength(1);
  });

  it("is read-only without onSelect: no buttons, the figures stay in the names", () => {
    render(<ListChart title="Søknader" points={points} series={series} kind="bars" unit="count" format={format} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getAllByRole("listitem")[2]!.getAttribute("aria-label")).toBe(
      "Ola: 7 søknader, Innvilget 2 søknader, Avslått 2 søknader");
  });

  it("hands the same points to `renderTable` when ?tabell= names the chart", () => {
    window.history.replaceState(null, "", "/?tabell=l1");
    render(<ListChart title="Søknader" points={points} series={series} kind="bars" unit="count" format={format}
      tableId="l1" renderTable={(t) => <p>tabell med {t.points.length} rader og {t.series.length} serier</p>} />);
    expect(screen.getByText("tabell med 5 rader og 2 serier")).toBeTruthy();
    window.history.replaceState(null, "", "/");
  });
});

describe("ListChart, line", () => {
  it("draws one line per series and breaks it at an empty bucket", () => {
    const { container } = render(<ListChart title="Per måned" points={points} series={series} kind="line"
      unit="count" format={format} onSelect={() => {}} />);
    const lines = [...container.querySelectorAll(".lline")];
    expect(lines.map((l) => l.getAttribute("class"))).toEqual(["lline ls0", "lline ls1"]);
    expect(lines[0]!.getAttribute("d")!.match(/M/g)).toHaveLength(1);
    expect(container.querySelector(".lbar")).toBeNull();
  });
});

describe("ListLegend", () => {
  it("has one swatch per series in stack order", () => {
    const { container } = render(<ListLegend series={series} />);
    expect([...container.querySelectorAll(".sw")].map((s) => s.className)).toEqual(["sw lsw ls0", "sw lsw ls1"]);
  });
});

describe("countTicks", () => {
  it("gives whole-number steps from 0", () => {
    expect(countTicks([15, 5, 7])).toEqual([0, 5, 10, 15]);
    expect(countTicks([7])).toEqual([0, 5, 10]);
    expect(countTicks([1])).toEqual([0, 1]);
    expect(countTicks([])).toEqual([0, 1]);
    expect(countTicks([0, 0])).toEqual([0, 1]);
    expect(countTicks([340])).toEqual([0, 200, 400]);
    expect(countTicks([63])).toEqual([0, 25, 50, 75]);
    for (const t of countTicks([3, 9, 13, 27])) expect(Number.isInteger(t)).toBe(true);
  });
});
