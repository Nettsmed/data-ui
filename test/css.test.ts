// The stylesheet reads the token contract and defines no colour value (ADR 0001 § Token contract).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("styles/data-ui.css", "utf8");
const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
const CONTRACT = [
  "--primary", "--ink-strong", "--ink", "--ink-muted", "--line", "--line-strong", "--series-current",
  "--series-prior-fill", "--series-prior-line", "--series-older", "--success", "--warning", "--chart-select",
];

describe("data-ui.css", () => {
  it("defines no custom property", () => {
    expect(code.match(/(^|[;{\s])--[\w-]+\s*:/g) ?? []).toEqual([]);
  });

  it("reads only tokens of the contract", () => {
    const used = new Set([...code.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
    expect([...used].filter((t) => !CONTRACT.includes(t))).toEqual([]);
  });

  it("tones a change success or warning, never danger (§ Colors)", () => {
    expect(code).toMatch(/\.chip\.good[^{]*\{[^}]*var\(--success\)/);
    expect(code).toMatch(/\.chip\.bad[^{]*\{[^}]*var\(--warning\)/);
    expect(code).not.toMatch(/danger/);
  });

  it("the comparison series is a mark, not only a colour: the tick uses --series-prior-line", () => {
    expect(code).toMatch(/\.sw\.tick\s*\{[^}]*border-top:[^;}]*var\(--series-prior-line\)/);
  });
});
