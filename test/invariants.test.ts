// Every rule must fail its own fixture (fixtures/bad/<rule>) and pass the clean one (fixtures/clean), like
// nettsmed-plattform's `lint:fixtures`. A rule that passes its own failing fixture protects nothing.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkInvariants, designInvariants, RULE_IDS, type RuleId } from "../src/invariants";
import { show, tsFiles } from "../src/invariants/scan";

const at = (dir: string) => ({
  ui: [`${dir}/ui`], css: `${dir}/app.css`, format: `${dir}/format.ts`,
});
const clean = { ui: ["fixtures/clean/ui"], css: "fixtures/clean/app.css", format: "fixtures/clean/format.ts" };

describe("each rule fails its own fixture", () => {
  it("there is a bad fixture for every rule and nothing else", () => {
    expect(readdirSync("fixtures/bad").sort()).toEqual([...RULE_IDS].sort());
  });

  for (const rule of RULE_IDS) {
    it(`${rule}: fails fixtures/bad/${rule} with file:line, in every fixture file`, () => {
      const found = checkInvariants(at(`fixtures/bad/${rule}`))[rule];
      expect(found.length).toBeGreaterThan(0);
      for (const h of found) expect(show(h)).toMatch(/^fixtures\/bad\/[\w-]+\/.+:\d+: /);
      const files = new Set(found.map((h) => h.file));
      for (const f of [...tsFiles(`fixtures/bad/${rule}/ui`)]) expect(files, f).toContain(f);
    });

    it(`${rule}: passes the clean fixture`, () => {
      expect(checkInvariants(clean)[rule as RuleId].map(show)).toEqual([]);
    });
  }

  it("a bad fixture trips its own rule", () => {
    for (const rule of RULE_IDS) {
      const all = checkInvariants(at(`fixtures/bad/${rule}`));
      const tripped = RULE_IDS.filter((id) => all[id].length > 0);
      expect(tripped, rule).toContain(rule);
    }
  });
});

describe("allow lists", () => {
  const bad = at("fixtures/bad/charts");
  it("a file glob silences a file", () => {
    expect(checkInvariants({ ...bad, allow: { charts: ["fixtures/bad/charts/ui/*.tsx"] } }).charts).toEqual([]);
  });
  it("file:line silences exactly that line", () => {
    const [first, ...rest] = checkInvariants(bad).charts;
    const allowed = checkInvariants({ ...bad, allow: { charts: [`${first.file}:${first.line}`] } }).charts;
    expect(allowed).toEqual(rest);
  });
  it("an allow entry for one rule does not silence another", () => {
    const own = at("fixtures/bad/number-format");
    expect(checkInvariants({ ...own, allow: { charts: ["**"] } })["number-format"].length).toBeGreaterThan(0);
  });
});

// The helper itself, registered the way a repo does it: the clean fixture passes all seven tests.
designInvariants(clean);
