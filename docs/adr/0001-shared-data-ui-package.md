---
status: accepted
date: 2026-12-04
decided-by: Sindre
amended-by: 0002 (where it lives, release)
---
# Charts, KPI fields and change chips come from one shared package, `@nettsmed/data-ui`

> Copied from `regnskapsanalyse` ADR 0025 (`docs/adr/0025-shared-data-ui-package.md`), where it was accepted. In the text,
> "here" and "this repo" mean regnskapsanalyse; `Chart.tsx:NNN` line references point into that repo. This repo is the
> package the ADR describes. `DESIGN.md` references in comments mean regnskapsanalyse `DESIGN.md`.

Chart, KPI-field and change-chip code lives in `Chart.tsx`, `KpiChip.tsx` and `CompanyView.tsx` here, and in
parallel form in `nettsmed-plattform` (`Linjegraf`, `Sparkline`, `Nokkeltall`, a local `Flis`). The rules that keep
them honest exist only in this repo's `test/design.test.ts`. We move the components and the rules into one small
package so every Nettsmed app draws the same chart, the same field and the same change chip.

## Decision

**Where it lives.** Package `@nettsmed/data-ui` in its own public repo `Nettsmed/data-ui`, consumed as
`github:Nettsmed/data-ui#vX.Y.Z`, the same way as `@nettsmed/chat-widget`. No registry token in Vercel. The only
runtime dependency is `react`.

**Release.** SemVer, a `CHANGELOG.md` (Keep a Changelog) and a tag `vX.Y.Z` made **after merge** with `/release`.
Consumers pin a tag and bump it on their own; no forced rollout. Never tag from an unmerged PR.

**Components compute no business numbers.** Sums, changes, ratios and `direction` come from the app (here:
`metrics.ts`) and arrive as props. Axis ticks and geometry (scales, band widths, paths, tick rounding) are layout and
live in the package. A component never adds up, subtracts or compares figures to decide a tone. This is the same rule
as `AGENTS.md` § Invariants (every number is computed in `metrics.ts`), carried across the package boundary.

### Component API

Names are English; user-visible text stays Norwegian and is passed in or defaults to the repo's labels.

| Component | Props (all values computed by the app) | From |
|---|---|---|
| `Chart` | `title`, `kind: "bar" \| "line"`, `points: { month, value, previous, change: { amount, ratio } }[]`, `selected?`, `onSelect(month)`, `currentLabel?`, `priorLabel?`, `tableId?`, `zoom?`, `summarize?` | `Chart.tsx:140` |
| `Sparkline` | `values: number[]`, `kind: "bar" \| "line"` | `Chart.tsx:859` |
| `Chip` | `change: { amount, ratio, direction: "good" \| "bad" \| "neutral" }`, `compare: string \| null`, `unit?: "kr" \| "ratio"` | `KpiChip.tsx:14` |
| `KpiField` | `label`, `when`, `value`, `chip` (a `Chip` element or props), `sparkline?`, `sub?`, `badge?`, `week?`, `href?` or `onOpen?`, `aria-label` text | `CompanyView.tsx:701` (`Kpi`), `:632` (`LgKpi`), plattform `Nokkeltall` |
| `Legend` | `line?`, `current?`, `prior?: string \| null` | `Chart.tsx:470` |

- **`ticks` is not a prop.** `Chart` derives its axis from the values with `axisTicks`/`balanceTicks`, which move from
  `metrics.ts` into the package: they pick tick positions, they do not produce a figure the user reads as a result.
- **`summarize` replaces the `@/server/metrics` import.** `Chart.tsx` today imports `rangeSummary` and uses it in
  `ZoomBar` to add up a dragged range. In the package, `Chart` takes
  `summarize(visible: ChartPoint[]): RangeSummary` from the app (the app passes `rangeSummary`). When `summarize` is
  absent, the zoom bar shows the months and no sum. `Chart` adds nothing up, which `test/design.test.ts` keeps
  checking on the package source.
- **`Chip` takes `direction` as given.** It never derives a tone from the sign of `amount`; the arrow follows the
  sign, the colour follows `direction` (`--success` good, `--warning` bad, never `--danger`).
- **Formatting.** The formatters chart and field need (`kr`, `signed`, `percent`, `signedRatio`, `axis`, month names)
  ship in the package as one `format` module. A repo's own format file re-exports it, so "numbers are formatted only
  in the repo's format file" still holds.

### Token contract

Styling is one CSS file, `data-ui.css`, that reads a fixed set of custom properties and defines none. Each repo maps
its own tokens to the contract in its global CSS.

| Token | Used for |
|---|---|
| `--primary` | current series, focus, selected state |
| `--ink-strong`, `--ink`, `--ink-muted` | figures, labels, axis text |
| `--line`, `--line-strong` | grid, hairlines, chip and field borders |
| `--series-current`, `--series-prior-fill`, `--series-prior-line`, `--series-older` | series by age (`--series-*`) |
| `--success`, `--warning` | change tone for good and bad |
| `--chart-select` | highlighted month behind the series |

Colour values exist only as tokens; the package CSS holds no hex, no gradients and no capitals by CSS.

Two allowances, enforced by `test/colours.test.ts`: tints (chip and badge backgrounds, hover, shadows) are
`color-mix()` of contract tokens over `transparent`, with no other colour argument; opaque surfaces (tooltip, KPI strip,
halos) use the system colour `Canvas`, so a dark theme must set `color-scheme: dark`.

Mapping example, `@nettsmed/plattform-ui` (`packages/ui/src/tokens.css`) to the contract. `--primary`, `--ink-*`,
`--line*`, `--success` and `--warning` have the same names, so they pass through unchanged. The series and select
tokens are the additions regnskapsanalyse already makes (`globals.css:14`):

```css
:root {
  /* same names in plattform-ui: no mapping needed for --primary, --ink-strong, --ink, --ink-muted, --line,
     --line-strong, --success, --warning */
  --series-current: var(--primary);
  --series-prior-fill: var(--line-strong);
  --series-prior-line: var(--line-control);
  --series-older: var(--line-strong);
  --chart-select: var(--primary-soft);
}
```

A repo with its own palette (Tverrkirkelig, LTU colours) maps the same names to its own values, for example
`--series-current: var(--ltu-blue)`.

### Shared invariants and what stays local

`@nettsmed/data-ui/invariants` exports vitest helpers; each repo calls them from its own `test/design.test.ts` with
its component, CSS and format paths. Errors read `file:line`. The package runs the helpers against fixture files that
must fail.

Shared (the seven rules from the plan):

1. Only `@nettsmed/data-ui` draws charts: no `recharts`, `chart.js`, `<polyline>` or own `*Chart`/`*Graf` functions.
2. A change is shown only with `Chip`: no `.delta`, no ▲/▼ text, no own pill.
3. A change is toned by direction, `success` for good and `warning` for bad, never `danger`; arrow and sign always show.
4. `danger` is only for errors, never for negative numbers.
5. Numbers are formatted only in the repo's format file (`toLocaleString`, `Intl.NumberFormat`, `toFixed`).
6. Colours exist only as tokens; no gradients, no capitals by CSS.
7. Every KPI field shows period and comparison, or the text «Ingen sammenligning valgt».

Stays local in each repo: Shell, AskPanel and other layout, RSC boundaries, the highlighted-month paint order test
that reads this repo's `globals.css`, `Table.tsx` and the table rule, and every rule on data access, tenancy and
metrics (`AGENTS.md` § Invariants other than the design block). In this repo `test/design.test.ts` keeps the local
rules and calls the shared helper for the seven.

### Scope

- **In:** `Chart`, `Sparkline`, `Chip`, `KpiField`, `Legend`, their formatters, the token contract, the invariants
  helper. Rollout order, per repo, is tracked in the Notion rows, not here.
- **Out:** tables (`Table.tsx` and plattform `DataTable` are the next round).
- **Tverrkirkelig** migration is internal Nettsmed time, not billable.
- **Utsikt** (private, uses recharts) takes the rules 2–5 and 7 in its own `design.test.ts` and not the package.

## Why

One drawing and one change-chip rule stop the apps drifting apart, and the test template makes CI fail when someone
draws their own chart or formats numbers by hand. A git-tag dependency needs no registry. Keeping numbers out of the
components means a wrong figure can only come from the app's computed layer, where the tests already are.

**Valgt bort:**

- Extend `@nettsmed/plattform-ui` in the monorepo: private package, drags in `@nettsmed/core` and shadcn, and needs a
  GitHub Packages token here and in Tverrkirkelig.
- Copy the code into each repo with a hash test: no infra, but the copies drift and the test only says "different".
- Keep `ticks` as a prop computed in `metrics.ts`: every app would have to import tick code, and the package
  could not run alone.
