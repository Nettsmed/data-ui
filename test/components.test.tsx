// Render tests for the package components (jsdom). Figures are fed in as props, as an app would.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  Chart, Chip, DetailChart, KpiField, Legend, Sparkline, Treemap, YearChart, type ChartPoint, type RangeSummary,
} from "../src";

const kr = (n: number) => n * 100;
const points: ChartPoint[] = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"].map((month, i) => ({
  month, value: kr(100 + i * 10), previous: kr(90 + i * 5), change: { amount: kr(10 + i * 5), ratio: 0.1 },
}));

beforeAll(() => {
  class RO {
    constructor(private cb: (e: { contentRect: { width: number } }[]) => void) {}
    observe() { this.cb([{ contentRect: { width: 640 } }]); }
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", RO);
});
afterEach(cleanup);

describe("Chip", () => {
  it("takes the tone from `direction`, not from the sign of the amount", () => {
    const { container } = render(
      <Chip change={{ amount: kr(-8_400), ratio: -0.05, direction: "good" }} compare="året før" />,
    );
    const chip = container.querySelector(".chip")!;
    expect(chip.className).toContain("good");
    expect(chip.textContent).toContain("−8 400");
    expect(chip.querySelector("svg path")?.getAttribute("d")).toBe("M12 5v14"); // arrow follows the sign: down
  });
  it("says «Ingen sammenligning valgt» without a comparison", () => {
    render(<Chip change={{ amount: 0, ratio: null, direction: "neutral" }} compare={null} />);
    expect(screen.getByText("Ingen sammenligning valgt")).toBeTruthy();
  });
  it("shows points for a ratio", () => {
    const { container } = render(
      <Chip change={{ amount: 0.12, ratio: null, direction: "good" }} compare="x" unit="ratio" />,
    );
    expect(container.textContent).toContain("+0,12");
  });
});

describe("Sparkline", () => {
  it("is decorative and draws nothing under two values", () => {
    expect(render(<Sparkline values={[1]} kind="bar" />).container.innerHTML).toBe("");
    const { container } = render(<Sparkline values={[1, 3, 2]} kind="bar" />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll("rect.now")).toHaveLength(1);
  });
  it("draws a line with an end dot for balances", () => {
    const { container } = render(<Sparkline values={[1, 3, 2]} kind="line" />);
    expect(container.querySelector("polyline")).toBeTruthy();
    expect(container.querySelector("circle")).toBeTruthy();
  });
});

describe("KpiField", () => {
  it("is a button that opens, with the Chip in its foot", () => {
    const onOpen = vi.fn();
    render(<KpiField label="Omsetning" when="Per 30.11.2026" value="1 250 000 kr" ariaLabel="Omsetning: 1 250 000 kr"
      chip={{ change: { amount: kr(100), ratio: 0.1, direction: "good" }, compare: "året før" }}
      sparkline={{ values: [1, 2, 3], kind: "bar" }} badge={{ text: "2 forfalt", tone: "warn" }} onOpen={onOpen} />);
    const field = screen.getByRole("button", { name: "Omsetning: 1 250 000 kr" });
    fireEvent.click(field);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(field.querySelector(".chip.good")).toBeTruthy();
    expect(field.querySelector(".spark")).toBeTruthy();
    expect(field.querySelector(".badge.warn")?.textContent).toBe("2 forfalt");
  });
  it("is a link with `href`", () => {
    render(<KpiField label="Bank" when="Nå" value="1 kr" ariaLabel="Bank" href="/bank" />);
    expect(screen.getByRole("link", { name: "Bank" }).getAttribute("href")).toBe("/bank");
  });
});

describe("Chart", () => {
  it("renders one button per month, with its figures in the label", () => {
    render(<Chart title="Omsetning" kind="bar" points={points} onSelect={() => {}} />);
    expect(screen.getAllByRole("button", { name: /^(januar|februar|mars|april|mai) 2026:/ })).toHaveLength(5);
  });
  it("reports the month on click", () => {
    const onSelect = vi.fn();
    render(<Chart title="Omsetning" kind="bar" points={points} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /^mars 2026:/ }));
    expect(onSelect).toHaveBeenCalledWith("2026-03");
  });
  it("shows the months and no sum without `summarize`", () => {
    const { container } = render(<Chart title="Omsetning" kind="bar" points={points} onSelect={() => {}} />);
    expect(container.querySelector(".zbar .lbl")?.textContent).toBe("jan. 2026–mai 2026");
    expect(container.querySelector(".zbar .num")).toBeNull();
  });
  it("shows the sum the app hands over via `summarize`", () => {
    const summarize = vi.fn((v: ChartPoint[]): RangeSummary => ({
      from: v[0].month, to: v.at(-1)!.month, flow: true, total: kr(999), previous: kr(900),
      change: { amount: kr(99), ratio: 0.11 },
    }));
    const { container } = render(<Chart title="Omsetning" kind="bar" points={points} onSelect={() => {}}
      summarize={summarize} />);
    expect(summarize).toHaveBeenCalledWith(points);
    expect(container.querySelector(".zbar .num")?.textContent).toContain("Sum 999 kr");
  });
  it("hands the points to `renderTable` when ?tabell= names the chart", () => {
    window.history.replaceState(null, "", "/?tabell=t1");
    render(<Chart title="Omsetning" kind="bar" points={points} onSelect={() => {}} tableId="t1"
      renderTable={(t) => <p>tabell med {t.points.length} rader</p>} />);
    expect(screen.getByText("tabell med 5 rader")).toBeTruthy();
    window.history.replaceState(null, "", "/");
  });
  it("draws a line chart with the end value", () => {
    const { container } = render(<Chart title="Bank" kind="line" points={points} onSelect={() => {}} />);
    expect(container.querySelector(".zline")).toBeTruthy();
    expect(container.querySelector(".zend")?.textContent).toContain("kr");
  });
});

describe("Chart, a month cut at a day", () => {
  const cut: ChartPoint[] = points.map((p, i) => (i === 4 ? { ...p, through: "2026-05-04" } : p));
  it("says «t.o.m. 4.» in the aria-label", () => {
    render(<Chart title="Omsetning" kind="bar" points={cut} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: /^mai 2026 \(t\.o\.m\. 4\.\):/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^april 2026:/ })).toBeTruthy();
  });
  it("says it in the tip title", () => {
    const { container } = render(<Chart title="Omsetning" kind="bar" points={cut} onSelect={() => {}} />);
    fireEvent.focus(screen.getByRole("button", { name: /^mai 2026 \(t\.o\.m\. 4\.\):/ }));
    fireEvent.mouseEnter(screen.getByRole("button", { name: /^mai 2026 \(t\.o\.m\. 4\.\):/ }));
    expect(container.querySelector(".tip .strong")?.textContent).toBe("Mai 2026 (t.o.m. 4.)");
  });
  it("says it under the bar when there is room, and only for that month", () => {
    const { container } = render(<Chart title="Omsetning" kind="bar" points={cut} onSelect={() => {}} />);
    const labels = [...container.querySelectorAll("svg text")].map((t) => t.textContent);
    expect(labels).toContain("mai (t.o.m. 4.)");
    expect(labels.filter((t) => t?.includes("t.o.m."))).toHaveLength(1);
  });
  it("hands `through` to the app's table", () => {
    window.history.replaceState(null, "", "/?tabell=t2");
    render(<Chart title="Omsetning" kind="bar" points={cut} onSelect={() => {}} tableId="t2"
      renderTable={(t) => <p>{t.points.at(-1)?.through}</p>} />);
    expect(screen.getByText("2026-05-04")).toBeTruthy();
    window.history.replaceState(null, "", "/");
  });
});

describe("Chart, without a comparison (`priorLabel` null)", () => {
  // What an app hands over when nothing is compared: `previous` 0 and the whole month as change. Neither is a figure.
  const alone: ChartPoint[] = points.map((p) => ({ ...p, previous: 0, change: { amount: p.value, ratio: null } }));
  const months = () => screen.getAllByRole("button", { name: /2026/ });
  const tipRows = (c: HTMLElement) => [...c.querySelectorAll(".tip .tip-row")].map((r) => r.textContent);

  for (const kind of ["bar", "line"] as const) {
    it(`${kind}: the label is the month and its amount only`, () => {
      render(<Chart title="Omsetning" kind={kind} points={alone} onSelect={() => {}} priorLabel={null} />);
      expect(months().map((b) => b.getAttribute("aria-label"))).toEqual([
        "januar 2026: 100\u00A0kr", "februar 2026: 110\u00A0kr", "mars 2026: 120\u00A0kr", "april 2026: 130\u00A0kr",
        "mai 2026: 140\u00A0kr",
      ]);
    });
    for (const [how, show] of [["pointer", fireEvent.mouseEnter], ["keyboard focus", fireEvent.focus]] as const) {
      it(`${kind}: the tip by ${how} is the month and its amount only`, () => {
        const { container } = render(<Chart title="Omsetning" kind={kind} points={alone} onSelect={() => {}}
          currentLabel="2026" priorLabel={null} />);
        show(months()[2]);
        expect(container.querySelector(".tip .strong")?.textContent).toBe("Mars 2026");
        expect(tipRows(container)).toEqual(["2026120\u00A0kr"]);
        expect(container.querySelector(".tip")?.textContent).not.toMatch(/året før|endring/i);
      });
    }
  }
  it("keeps the day a cut month ends at", () => {
    const cut = alone.map((p, i) => (i === 4 ? { ...p, through: "2026-05-04" } : p));
    render(<Chart title="Omsetning" kind="bar" points={cut} onSelect={() => {}} priorLabel={null} />);
    expect(months()[4].getAttribute("aria-label")).toBe("mai 2026 (t.o.m. 4.): 140\u00A0kr");
  });
  it("still hands `renderTable` a string", () => {
    window.history.replaceState(null, "", "/?tabell=t3");
    render(<Chart title="Omsetning" kind="bar" points={alone} onSelect={() => {}} tableId="t3" priorLabel={null}
      renderTable={(t) => <p>{t.priorLabel}</p>} />);
    expect(screen.getByText("Året før")).toBeTruthy();
    window.history.replaceState(null, "", "/");
  });
  it("with a comparison the tip and the label are unchanged, named or by default", () => {
    for (const [priorLabel, name] of [[undefined, "Året før"], ["Året før", "Året før"]] as const) {
      const { container, unmount } = render(<Chart title="Omsetning" kind="bar" points={points} onSelect={() => {}}
        {...(priorLabel ? { priorLabel } : {})} />);
      expect(months()[2].getAttribute("aria-label"))
        .toBe("mars 2026: 120\u00A0kr, året før 100\u00A0kr, endring +20 kr (+10,0\u00A0%)");
      fireEvent.focus(months()[2]);
      expect(tipRows(container)).toEqual([
        "Valgt periode120\u00A0kr", `${name}100\u00A0kr`, "Endring+20\u00A0kr · +10,0\u00A0%",
      ]);
      unmount();
    }
  });
  it("the zoom bar holds the sum only, and names what it is compared with when something is", () => {
    const summarize = (v: ChartPoint[]): RangeSummary => ({
      from: v[0].month, to: v.at(-1)!.month, flow: true, total: kr(600), previous: 0,
      change: { amount: kr(600), ratio: null },
    });
    const bar = (priorLabel: string | null) => {
      const { container, unmount } = render(<Chart title="Omsetning" kind="bar" points={alone} onSelect={() => {}}
        priorLabel={priorLabel} summarize={summarize} />);
      const text = container.querySelector(".zbar .num")?.textContent;
      unmount();
      return text;
    };
    expect(bar(null)).toBe("Sum 600\u00A0kr");
    expect(bar("Forrige periode")).toBe("Sum 600\u00A0kr · +600 kr mot forrige periode (—)");
  });
});

describe("Chart, with a named comparison (`priorLabel`)", () => {
  for (const kind of ["bar", "line"] as const) {
    for (const [priorLabel, spoken] of [
      ["Forrige periode", "forrige periode"], ["samme periode i fjor", "samme periode i fjor"],
    ] as const) {
      it(`${kind}: every month's label says «${spoken}», as the tip does, never «året før»`, () => {
        const { container } = render(<Chart title="Omsetning" kind={kind} points={points} onSelect={() => {}}
          priorLabel={priorLabel} />);
        const months = screen.getAllByRole("button", { name: /2026/ });
        expect(months).toHaveLength(5);
        for (const b of months) expect(b.getAttribute("aria-label")).not.toMatch(/året før/i);
        expect(months[2].getAttribute("aria-label"))
          .toBe(`mars 2026: 120\u00A0kr, ${spoken} 100\u00A0kr, endring +20 kr (+10,0\u00A0%)`);
        fireEvent.focus(months[2]);
        expect([...container.querySelectorAll(".tip .tip-row")].map((r) => r.textContent)).toEqual([
          "Valgt periode120\u00A0kr", `${priorLabel}100\u00A0kr`, "Endring+20\u00A0kr · +10,0\u00A0%",
        ]);
      });
    }
  }
});

describe("YearChart, DetailChart, Treemap, Legend", () => {
  it("YearChart has a button per year and month with a value", () => {
    const years = [
      { year: 2025, values: Array.from({ length: 12 }, (_, i) => kr(10 + i)), through: 12, partial: false },
      { year: 2026, values: [kr(11), kr(12), ...Array(10).fill(null)], through: 2, partial: true },
    ];
    render(<YearChart title="År over år" kind="bar" years={years} onSelect={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(14);
  });
  it("DetailChart is an image without `onSelect` and buttons with it", () => {
    const pts = ["2026-01", "2026-02", "2026-03"].map((month, i) => ({
      month, inPeriod: i > 0, value: kr(i + 1), previous: kr(i), unadjusted: null,
    }));
    const { rerender } = render(<DetailChart title="Bank" points={pts} unit="kr" />);
    expect(screen.getByRole("img")).toBeTruthy();
    rerender(<DetailChart title="Bank" points={pts} unit="kr" onSelect={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });
  it("Treemap prints each tile's name, amount and share", () => {
    const { container } = render(<Treemap shape="wide" width={100} tiles={[
      { key: "a", name: "Produkt A", net: kr(5_000), share: 0.5, x: 0, y: 0, w: 50, h: 100 },
    ]} />);
    expect(screen.getByText("Produkt A")).toBeTruthy();
    expect(container.textContent).toContain("5\u00A0000\u00A0kr · 50,0\u00A0%");
  });
  it("Legend marks the comparison as a line, not only a colour", () => {
    const { container } = render(<Legend />);
    expect(container.querySelector(".sw.tick")).toBeTruthy();
  });
});
