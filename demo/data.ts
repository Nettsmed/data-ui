// Demo data. This file plays the app: it is where sums, changes, ratios and directions are computed. The package
// components receive the results as props and compute none of them.
import type { ChartPoint, Change, DetailPoint, Direction, ListPoint, RangeSummary, Tile, YearSeries } from "../src";
import { monthShort } from "../src/format";

const kr = (n: number) => n * 100;
const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`);

export const change = (value: number, previous: number): Change => ({
  amount: value - previous, ratio: previous === 0 ? null : (value - previous) / Math.abs(previous),
});

/** The app's rule for a tone: more revenue is good, more cost is bad. The package never decides this. */
export const direction = (c: Change, moreIsGood: boolean): Direction =>
  c.amount === 0 ? "neutral" : (c.amount > 0) === moreIsGood ? "good" : "bad";

const revenue = [820, 910, 1010, 960, 1120, 1180, 740, 790, 1230, 1290, 1340, 1410];
const lastYear = [760, 880, 940, 1010, 1040, 1100, 800, 770, 1150, 1210, 1260, 1300];
const result = [120, 90, 180, -40, 210, 260, -80, -20, 240, 310, 330, 360];
const resultLast = [100, 110, 150, 20, 180, 200, -30, -60, 200, 250, 280, 300];
const bank = [713, 760, 802, 790, 845, 880, 902, 940, 996, 1010, 1060, 1097];
const bankLast = [640, 655, 690, 700, 720, 770, 790, 800, 830, 870, 900, 940];

const toPoints = (a: number[], b: number[]): ChartPoint[] =>
  a.map((v, i) => ({ month: MONTHS[i], value: kr(v), previous: kr(b[i]), change: change(kr(v), kr(b[i])) }));

/** The last month is cut at the snapshot date (year to date), as the app hands it over. */
export const revenuePoints = toPoints(revenue, lastYear).map((p, i, all) =>
  i === all.length - 1 ? { ...p, through: "2026-12-04" } : p);
export const resultPoints = toPoints(result, resultLast);
export const bankPoints = toPoints(bank, bankLast);

/** The app's range summary: sums for flows, first-to-last for balances. */
export const summarizer = (flow: boolean) => (visible: ChartPoint[]): RangeSummary => {
  const from = visible[0].month;
  const to = visible[visible.length - 1].month;
  if (!flow) {
    const first = visible[0].value;
    const last = visible[visible.length - 1].value;
    return { from, to, flow, first, last, change: change(last, first) };
  }
  const total = visible.reduce((s, p) => s + p.value, 0);
  const previous = visible.reduce((s, p) => s + p.previous, 0);
  return { from, to, flow, total, previous, change: change(total, previous) };
};

const grow = (base: number[], f: number) => base.map((v) => kr(Math.round(v * f)));
export const years: YearSeries[] = [
  { year: 2024, values: grow(lastYear, 0.88), through: 12, partial: false },
  { year: 2025, values: grow(lastYear, 1), through: 12, partial: false },
  { year: 2026, values: [...grow(revenue, 1).slice(0, 10), null, null], through: 10, partial: true },
];
const running = (s: YearSeries): YearSeries => {
  let sum = 0;
  return { ...s, values: s.values.map((v) => (v === null ? null : (sum += v))) };
};
export const cumulativeYears = years.map(running);

export const detail: DetailPoint[] = MONTHS.map((month, i) => ({
  month, inPeriod: i >= 6, value: kr(bank[i]), previous: kr(bankLast[i]), unadjusted: kr(bank[i] - 90),
}));

const total = 4_200;
export const tiles: Tile[] = [
  { key: "a", name: "Abonnement", net: kr(2_100), share: 2_100 / total, x: 0, y: 0, w: 50, h: 100 },
  { key: "b", name: "Prosjekt", net: kr(1_200), share: 1_200 / total, x: 50, y: 0, w: 30, h: 100 },
  { key: "c", name: "Support", net: kr(600), share: 600 / total, x: 80, y: 0, w: 20, h: 60 },
  { key: "d", name: "Annet", net: kr(300), share: 300 / total, x: 80, y: 60, w: 20, h: 40 },
];

export { kr as øre };

// --- ListChart: the app's figures per bucket (what TK intern would hand over after its own SQL and fold). ---
export const listSeries = ["Innvilget", "Til behandling", "Avslått"];
export const byOrdning: ListPoint[] = [
  { key: "frifond", label: "Frifond", values: { Innvilget: 48, "Til behandling": 9, Avslått: 6 }, total: 63 },
  { key: "musiker", label: "Musikerstøtte", values: { Innvilget: 21, "Til behandling": 4, Avslått: 2 }, total: 27 },
  { key: "tale", label: "Talestøtte", values: { Innvilget: 14, "Til behandling": 2, Avslått: 1 }, total: 17 },
  { key: "oppstart", label: "Oppstartsstøtte", values: { Innvilget: 8, "Til behandling": 3 }, total: 11 },
  { key: "andre", label: "Andre", values: { Innvilget: 5, "Til behandling": 1, Avslått: 1 }, total: 7, folded: true },
];
export const kronerByLokallag: ListPoint[] = [
  ["echo", "Echo Kristiansand", 18_500_000], ["nw", "North Worship", 12_250_000], ["ung", "Ung i Bergen", 9_800_000],
  ["sol", "Solstrand", 6_400_000], ["tro", "Tromsø Unge", 4_100_000], ["andre", "Andre (14)", 11_300_000],
].map(([key, label, ore]) => ({
  key: key as string, label: label as string, values: { Tildelt: ore as number }, total: ore as number,
  ...(key === "andre" ? { folded: true } : {}),
}));
export const perMonth: ListPoint[] = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map((m, i) => {
  const inn = [6, 4, 11, 14, 9, 7][i]!;
  const beh = [2, 3, 2, 5, 4, 6][i]!;
  const avs = [1, 0, 2, 2, 1, 0][i]!;
  return { key: m, label: monthShort(m)!, values: { Innvilget: inn, "Til behandling": beh, Avslått: avs },
    total: [9, 7, 15, 21, 14, 13][i]! };
});
