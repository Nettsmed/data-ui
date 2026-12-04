// `@nettsmed/data-ui/invariants`: the seven design rules as vitest tests, for repos using the package.
//
//   // test/design.test.ts
//   import { designInvariants } from "@nettsmed/data-ui/invariants";
//   designInvariants({
//     ui: ["src/components", "src/app"], css: "src/app/globals.css", format: "src/components/format.ts",
//   });
//
// Paths are relative to the working directory (the repo root under `vitest run`). Every failure reads «file:line».
import { describe, expect, it } from "vitest";
import { RULE_IDS, RULES, type RuleConfig, type RuleId } from "./rules";
import { allowed, rel, show, type Hit } from "./scan";

export { RULE_IDS, type RuleId };
export type InvariantsConfig = RuleConfig & {
  /** Per rule: file globs (`src/components/Chart.tsx`, `src/legacy/**`) or `file:line` that may break it. */
  allow?: Partial<Record<RuleId, string[]>>;
};

/** What breaks each rule, without registering tests (the package runs this against its fixtures). */
export function checkInvariants(config: InvariantsConfig): Record<RuleId, Hit[]> {
  // `./src/app/globals.css` and `src/app/globals.css` are the same file: one Hit.file, so allow entries match.
  const c = { ...config, ui: config.ui.map(rel), css: rel(config.css), format: rel(config.format) };
  return Object.fromEntries(RULES.map((r) =>
    [r.id, r.find(c).filter((h) => !allowed(h, config.allow?.[r.id]))])) as Record<RuleId, Hit[]>;
}

/** Register one test per rule. Call it once from the repo's `test/design.test.ts`. */
export function designInvariants(config: InvariantsConfig): void {
  describe("design invariants (@nettsmed/data-ui)", () => {
    let cache: Record<RuleId, Hit[]> | undefined;
    const found = () => (cache ??= checkInvariants(config));
    RULES.forEach((rule, i) => {
      it(`${i + 1}. ${rule.title}`, () => {
        expect(found()[rule.id].map(show)).toEqual([]);
      });
    });
  });
}
