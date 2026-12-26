// Colours exist only as tokens (ADR 0001 § Token contract): scans src/**/*.ts(x) AND styles/data-ui.css.
// Fails on hex, rgb()/hsl()/oklch(), gradients and named colours, and on color-mix() unless every colour argument is
// a contract var(--token) or `transparent`. The system colour `Canvas` is allowed (see the ADR). Failures read file:line.
import { describe, expect, it } from "vitest";
import {
  colorMixOffenders, FUNCTIONS, HEX, lines, literalOffenders, NAMED_PROP, NAMED_VALUE, show, tsFiles,
} from "../src/invariants/scan";

const CONTRACT = [
  "--primary", "--ink-strong", "--ink", "--ink-muted", "--line", "--line-strong", "--series-current",
  "--series-prior-fill", "--series-prior-line", "--series-older", "--success", "--warning", "--chart-select",
];

const SOURCES = [...tsFiles("src"), "styles/data-ui.css"];
const literals = (f: string) => literalOffenders(f).map(show);
const mixes = (f: string) => colorMixOffenders(f, CONTRACT).map(show);

describe("colours exist only as tokens (src and styles)", () => {
  it("scans the TypeScript source and the stylesheet", () => {
    expect(SOURCES).toContain("styles/data-ui.css");
    expect(SOURCES.some((f) => f.endsWith("Chip.tsx"))).toBe(true);
  });

  it("no hex, rgb/hsl function, gradient or named colour", () => {
    expect(SOURCES.flatMap(literals)).toEqual([]);
  });

  it("color-mix() mixes only contract tokens and transparent", () => {
    expect(SOURCES.flatMap(mixes)).toEqual([]);
  });

  it("the system colour Canvas is a stylesheet matter: never in TypeScript", () => {
    const offenders = tsFiles("src").flatMap((f) => lines(f).filter((l) => /\bCanvas\b/.test(l.text))
      .map((l) => `${f}:${l.n}: ${l.text.trim()}`));
    expect(offenders).toEqual([]);
  });
});

describe("the scanner catches what it must", () => {
  const run = (re: RegExp[], s: string) => re.some((r) => r.test(s));
  it("hex, named, functions and shorthand", () => {
    expect(run([HEX], 'style={{ color: "#ff0000" }}')).toBe(true);
    expect(run([NAMED_PROP], 'style={{ background: "red" }}')).toBe(true);
    expect(run([NAMED_VALUE], "border: 1px solid red;")).toBe(true);
    expect(run([FUNCTIONS], "color: rgba(0, 0, 0, .5)")).toBe(true);
    expect(run([FUNCTIONS], "background: linear-gradient(red, blue)")).toBe(true);
    expect(run([HEX, FUNCTIONS, NAMED_PROP, NAMED_VALUE], "border-top: 2px solid var(--series-prior-line);")).toBe(false);
  });
});
