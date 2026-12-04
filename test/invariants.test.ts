// Every rule must fail its own fixture (fixtures/bad/<rule>) at exactly the lines listed here, and pass the clean one
// (fixtures/clean), like nettsmed-plattform's `lint:fixtures`. A rule that passes its own failing fixture protects
// nothing, and a pattern that stops matching must turn this test red: the sets are exact, one line per pattern.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkInvariants, designInvariants, RULE_IDS, type RuleId } from "../src/invariants";
import { allowed, show } from "../src/invariants/scan";

const at = (dir: string) => ({ ui: [`${dir}/ui`], css: `${dir}/app.css`, format: `${dir}/format.ts` });
// The clean format file sits inside `ui` on purpose: it formats numbers and is the one file allowed to.
const clean = {
  ui: ["fixtures/clean/ui", "fixtures/clean/format.ts"],
  css: "fixtures/clean/app.css",
  format: "fixtures/clean/format.ts",
};

const B = "fixtures/bad";
/** The exact file:line each rule must report on its own fixture (one fixture line per pattern). */
const EXPECTED: Record<RuleId, string[]> = {
  charts: [1, 2, 3, 4, 5, 6].map((n) => `${B}/charts/ui/OwnChart.tsx:${n}`),
  "change-chip": [
    ...[2, 3, 4, 5, 6].map((n) => `${B}/change-chip/ui/OwnChange.tsx:${n}`),
    ...[1, 2, 3].map((n) => `${B}/change-chip/app.css:${n}`),
  ],
  "change-tone": [`${B}/change-tone/app.css:2`, ...[2, 3, 4].map((n) => `${B}/change-tone/ui/SignTone.tsx:${n}`)],
  danger: [`${B}/danger/app.css:2`, `${B}/danger/ui/NegativeRed.tsx:1`],
  "number-format": [1, 2, 3, 4].map((n) => `${B}/number-format/ui/OwnFormat.tsx:${n}`),
  colours: [
    ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${B}/colours/app.css:${n}`),
    ...[2, 3, 4, 5, 6, 7, 8].map((n) => `${B}/colours/ui/Colours.tsx:${n}`),
  ],
  // 6 no period or comparison, 7 no comparison, 8 a spread nested in the chip is not the field's, 9 multi-line, 11 own.
  "kpi-comparison": [6, 7, 8, 9, 11].map((n) => `${B}/kpi-comparison/ui/OwnKpi.tsx:${n}`),
};
const where = (hits: { file: string; line: number }[]) => hits.map((h) => `${h.file}:${h.line}`).sort();

describe("each rule fails its own fixture, at exactly the expected lines", () => {
  it("there is a bad fixture for every rule and nothing else", () => {
    expect(readdirSync(B).sort()).toEqual([...RULE_IDS].sort());
  });

  for (const rule of RULE_IDS) {
    it(`${rule}: reports exactly ${EXPECTED[rule].length} places in fixtures/bad/${rule}`, () => {
      const found = checkInvariants(at(`${B}/${rule}`))[rule];
      expect(where(found)).toEqual([...EXPECTED[rule]].sort());
      for (const h of found) expect(show(h)).toMatch(/^fixtures\/bad\/[\w-]+\/.+:\d+: /);
    });

    it(`${rule}: passes the clean fixture`, () => {
      expect(checkInvariants(clean)[rule].map(show)).toEqual([]);
    });
  }
});

describe("the scanners keep their edges", () => {
  it("a missing ui path is a finding, not an empty scan", () => {
    const found = checkInvariants({ ...clean, ui: [...clean.ui, "fixtures/nope"] });
    const message = ["fixtures/nope:0: ui path does not exist: fixtures/nope"];
    for (const id of RULE_IDS) expect(found[id].map(show)).toEqual(message);
  });

  it("`./path` and `path` are the same file, so allow entries match either way", () => {
    const plain = checkInvariants(at(`${B}/colours`)).colours;
    const dotted = checkInvariants({ ...at(`${B}/colours`), css: `./${B}/colours/app.css` }).colours;
    expect(where(dotted)).toEqual(where(plain));
    const allow = { colours: [`${B}/colours/app.css`] };
    const cfg = { ...at(`${B}/colours`), css: `./${B}/colours/app.css`, allow };
    expect(where(checkInvariants(cfg).colours)).toEqual(where(plain).filter((h) => !/app\.css:\d+$/.test(h)));
  });
});

describe("allow lists", () => {
  const bad = at(`${B}/charts`);
  it("a file glob silences a file", () => {
    expect(checkInvariants({ ...bad, allow: { charts: [`${B}/charts/ui/*.tsx`] } }).charts).toEqual([]);
  });
  it("file:line silences exactly that line", () => {
    const [first, ...rest] = checkInvariants(bad).charts;
    const allow = { charts: [`${first.file}:${first.line}`] };
    expect(checkInvariants({ ...bad, allow }).charts).toEqual(rest);
  });
  it("an allow entry for one rule does not silence another", () => {
    const own = at(`${B}/number-format`);
    expect(checkInvariants({ ...own, allow: { charts: ["**"] } })["number-format"].length).toBeGreaterThan(0);
  });
  it("globs: `.` is literal, `*` stays in a directory, `**` crosses directories", () => {
    const hit = (file: string) => ({ file, line: 1, text: "" });
    expect(allowed(hit("a/bXc"), ["a/b.c"])).toBe(false);
    expect(allowed(hit("a/b.c"), ["a/b.c"])).toBe(true);
    expect(allowed(hit("a/b/c.ts"), ["a/*.ts"])).toBe(false);
    expect(allowed(hit("a/b/c.ts"), ["a/**"])).toBe(true);
    expect(allowed(hit("a/c.ts"), ["a/c.ts:2"])).toBe(false);
    expect(allowed(hit("a/c.ts"), ["a/c.ts:1"])).toBe(true);
  });
});

// The helper itself, registered the way a repo does it: the clean fixture passes all seven tests.
designInvariants(clean);
