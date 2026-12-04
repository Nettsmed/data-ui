// The seven design rules (ADR 0001 § Shared invariants). Each rule returns the places that break it.
import { existsSync } from "node:fs";
import {
  colorMixOffenders, cssRules, hits, lines, literalOffenders, missingPaths, rel, tsFiles, type Hit,
} from "./scan";

export type RuleConfig = { ui: string[]; css: string; format: string };
export const RULE_IDS = [
  "charts", "change-chip", "change-tone", "danger", "number-format", "colours", "kpi-comparison",
] as const;
export type RuleId = (typeof RULE_IDS)[number];
export type Rule = { id: RuleId; title: string; find: (c: RuleConfig) => Hit[] };

const uiFiles = (c: RuleConfig) => c.ui.flatMap(tsFiles);
const inUi = (c: RuleConfig, re: RegExp, skip: (line: string) => boolean = () => false) =>
  uiFiles(c).flatMap((f) => hits(f, re).filter((h) => !skip(h.text)));
const cssHits = (c: RuleConfig, re: RegExp) => hits(c.css, re, true);

const CHART = /["'](recharts|chart\.js)(\/[^"']*)?["']|<polyline\b|\b(function|const|let|class)\s+\w*(Chart|Graf)\b/;
const OWN_CHANGE = /className=\{?["'`][^"'`]*\b(delta|chip)\b|[▲▼]|\.delta\b|\bfunction\s+(Chip|Delta)\b/;
const OWN_PILL = /className=\{?["'`][^"'`]*\bpill\b/; // a pill is a change only when the line talks about one
const OWN_CHANGE_CSS = /\.(delta|chip)\b|content\s*:[^;]*[▲▼]/;
const CHANGE_WORD = /chip|change|delta|direction|good|bad/i;
const TONE_WORD = /good|bad|success|warning|danger|tone|direction/i;
const SIGN_TONE = /\b\w*(amount|delta|change|diff)\w*\s*[<>]=?\s*0\s*\?/i; // `amount > 0 ? "good" : "bad"`
const HIDDEN = /\b(hide|no)(Sign|Arrow)\b/;
const ERROR_CONTEXT = /role=["']alert["']|\berr(or)?\b/i;
const FORMATTING = /toLocaleString|Intl\.NumberFormat|\.toFixed\(|toPrecision\(/;
const UPPERCASE = /\btextTransform\b|(?<=[\s"'`])uppercase(?=[\s"'`])/;

/**
 * The `<KpiField …>` tags of a file. `text` runs to the `>` that closes the tag; `top` is what the tag itself says:
 * attribute names at brace depth 0, strings and `{…}` values emptied, a spread written `{...x}` kept as «...».
 * A `>` inside a string or braces does not end the tag, and a prop nested in `chip={<Chip …/>}` is not the field's.
 */
function kpiFields(file: string): { hit: Hit; top: string }[] {
  const text = lines(file).map((l) => l.text).join("\n");
  return [...text.matchAll(/<KpiField\b/g)].map((m) => {
    let depth = 0;
    let top = "";
    let i = m.index! + m[0].length;
    for (; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"' || ch === "'" || ch === "`") {
        for (i++; i < text.length && text[i] !== ch; i++) if (text[i] === "\\") i++;
      } else if (ch === "{") {
        if (depth === 0 && text.startsWith("{...", i)) top += " ...";
        depth++;
      } else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
      else if (depth === 0) top += ch;
    }
    const line = text.slice(0, m.index).split("\n").length;
    return { hit: { file, line, text: text.slice(m.index, i + 1) }, top };
  });
}

/** The tag sets the prop itself, or spreads props onto the field from somewhere we cannot see. */
const has = (top: string, prop: string) => top.includes(`${prop}=`) || top.includes(" ...");

const missingComparison = (c: RuleConfig): Hit[] => uiFiles(c).flatMap(kpiFields)
  .filter(({ top }) => !(has(top, "when") && has(top, "chip")))
  .map(({ hit }) => ({ ...hit, text: `<KpiField> lacks period or comparison: ${hit.text.replace(/\s+/g, " ")}` }));

const dangerOutsideErrors = (c: RuleConfig): Hit[] => [
  ...cssRules(c.css).filter((r) => /var\(--danger/.test(r.body) && !/^:root|^\[data-theme|^html/.test(r.selector))
    .filter((r) => !ERROR_CONTEXT.test(r.selector))
    .map((r) => ({ file: rel(c.css), line: r.line, text: `${r.selector} { … var(--danger) … }` })),
  ...inUi(c, /\bdanger\b/, (l) => ERROR_CONTEXT.test(l)),
];

const changeTone = (c: RuleConfig): Hit[] => [
  ...cssRules(c.css).filter((r) => /\.(chip|delta|pill|good|bad)\b/.test(r.selector) && /var\(--danger/.test(r.body))
    .map((r) => ({ file: rel(c.css), line: r.line, text: `${r.selector} { … var(--danger) … }` })),
  ...inUi(c, /\bdanger\b/).filter((h) => CHANGE_WORD.test(h.text)),
  ...inUi(c, SIGN_TONE).filter((h) => TONE_WORD.test(h.text)),
  ...inUi(c, HIDDEN),
];

const colours = (c: RuleConfig): Hit[] => [
  ...[...uiFiles(c), c.css].flatMap((f) => [...literalOffenders(f, true), ...colorMixOffenders(f, null, true)]),
  ...inUi(c, UPPERCASE), ...cssHits(c, /text-transform\s*:\s*uppercase/),
];

const numbers = (c: RuleConfig): Hit[] => existsSync(c.format)
  ? uiFiles(c).filter((f) => f !== rel(c.format)).flatMap((f) => hits(f, FORMATTING))
  : [{ file: rel(c.format), line: 0, text: "format file does not exist: set `format` to the repo's formatter" }];

const rules: Rule[] = [
  { id: "charts", title: "only @nettsmed/data-ui draws charts", find: (c) => inUi(c, CHART) },
  { id: "change-chip", title: "a change is shown only by Chip",
    find: (c) => [...inUi(c, OWN_CHANGE), ...inUi(c, OWN_PILL).filter((h) => CHANGE_WORD.test(h.text)),
      ...cssHits(c, OWN_CHANGE_CSS)] },
  { id: "change-tone", find: changeTone,
    title: "a change is toned by direction: success good, warning bad, never danger" },
  { id: "danger", title: "danger is for errors, never for negative numbers", find: dangerOutsideErrors },
  { id: "number-format", title: "numbers are formatted only in the format file", find: numbers },
  { id: "colours", title: "colours only as tokens; no gradients, no CSS uppercase", find: colours },
  { id: "kpi-comparison", title: "every KPI field has period and comparison, or «Ingen sammenligning valgt»",
    find: (c) => [...missingComparison(c), ...inUi(c, /className=\{?["'`]kpi(?![\w-])/)] },
];

/** Every rule also reports a configured `ui` path that does not exist. */
export const RULES: Rule[] = rules.map((r) => ({ ...r, find: (c) => [...missingPaths(c.ui), ...r.find(c)] }));
