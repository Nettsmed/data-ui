# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.5.1] - 2026-12-26

No change in the package. The first version released by the workflow, which ties npm to this repository.

## [0.5.0] - 2026-12-26

### Changed

- The package is on npm: `npm install @nettsmed/data-ui`. Its source moved to `packages/data-ui` in a workspace that
  holds several packages; names, exports and behaviour are unchanged. Older git tags and commits still install; later
  versions come from npm only (AR-1758).

## [0.4.1] - 2026-12-25

### Fixed

- `Chart` with `priorLabel={null}` (no comparison) no longer says «Året før 0 kr» and a change in the tip and in each
  month's `aria-label`: both hold the month and its amount only, as the plot already did. `renderTable` still
  gets `priorLabel` as a string (AR-1739).
- `Chart`: a month's `aria-label` names the comparison it is given («Forrige periode» reads «forrige periode 100 kr»)
  instead of always «året før», as the tip and the zoom bar already did. Unchanged with the default label (AR-1739).
- `Chart` no longer has an unused import, which failed the `tsc` of a consumer with `noUnusedLocals`. `typecheck:strict`
  checks for it (AR-1739).

## [0.4.0] - 2026-12-19

### Added

- `ListChart`: a chart over a list's rows, with a categorical or time-bucket x axis (status, ordning, lokallag, month).
  `kind: "bars"` stacks one colour per series, `kind: "line"` draws one line per series. Points are
  `{ key, label, values, total, folded?, empty? }`: the app computes every figure, folds «Andre» itself (`folded`) and
  marks buckets with no rows (`empty`); the chart never folds, sums or sorts, and the label over a bar is the given
  `total`. Each bucket is a button (↵/Space selects, ← → move) that calls `onSelect(key, label)`; the selected bucket
  is marked with `--chart-select`. `unit: "kr" | "count"` picks the axis; `format(n)` is the app's. «Vis som tabell»
  via `tableId` and `renderTable` like `Chart`. Motion 200 ms, off under `prefers-reduced-motion` (AR-1167, TSK-22657).
- `ListLegend`, `countTicks` (whole-number axis for counts), `countAxis` in `format`, the `ListPoint` type, and
  `bucketLabel`/`seriesClass` for apps that draw their own table or legend in the same form.
- Demo section and screenshots `docs/screenshots/listchart-{1440,390}-{light,dark}.png`. `npm run screenshots` takes
  `CHROMIUM_PATH` for a preinstalled Chromium.

### Changed

- `useWidth` moved from `Chart.tsx` to `src/use-width.ts`, shared by `Chart` and `ListChart`. No behaviour change.

## [0.3.1] - 2026-12-04

### Fixed

- The source type-checks under `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Consumers ship a strict
  tsconfig and type-check this package's TypeScript source (`transpilePackages`); v0.3.0 failed their `tsc` with 25
  errors in `Chart`, `YearChart`, `KpiField`, `Sparkline`, `ticks` and `invariants/scan`. No behaviour change.

### Added

- `npm run typecheck:strict` (`tsconfig.strict.json`, `src` only), run in CI so the source stays strict-clean (TSK-22304).

## [0.3.0] - 2026-12-04

### Added

- `ChartPoint.through?`: the date a month that is not over is cut at (year to date to the snapshot date), computed by
  the app. `Chart` labels that month «(t.o.m. 4.)» in the tip title, the `aria-label` and the table (via
  `renderTable`'s `points`), and under its bar when there is room. Catch-up with regnskapsanalyse #64 (TSK-22304).
- `monthName(month, through?)` in `tip.ts`; `monthTitle` takes the same optional `through`.

### Fixed

- `peerDependencies.vitest` widened to `^3 || ^4 || ^5` (still optional): installing into a repo on vitest 4 or 5 no
  longer fails with ERESOLVE.

## [0.2.0] - 2026-12-04

### Added

- `@nettsmed/data-ui/invariants`: `designInvariants(config)` registers the seven design rules as vitest tests for any
  repo (`ui` dirs, `css`, `format`, optional per-rule `allow`); `checkInvariants(config)` returns the findings. Failures
  read `file:line` (TSK-22304).
- `fixtures/bad/<rule>` and `fixtures/clean`: every rule must fail its own fixture and pass the clean one.
- `AGENTS-block.md`: the text repos paste under `### Design invariants`.
- `vitest` as an optional peer dependency (only the invariants export needs it).

### Changed

- The scanners of `test/colours.test.ts` moved to `src/invariants/scan.ts` and are shared with the helper.

## [0.1.0] - 2026-12-04

### Added

- `Chart`, `YearChart`, `DetailChart`, `Treemap`, `Sparkline`, `Chip`, `KpiField` and `Legend` (`YearLegend`,
  `DetailLegend`), extracted from regnskapsanalyse (TSK-22304).
- `axisTicks` and `balanceTicks` (axis geometry); `Chart`, `YearChart` and `DetailChart` derive their axis from the values.
- `@nettsmed/data-ui/format`: `kroner`, `kr`, `signed`, `percent`, `ratio`, `signedRatio`, `axis`, `monthShort`,
  `monthLong`, `period`, `date`.
- `@nettsmed/data-ui/data-ui.css` on the token contract; it defines no colour value.
- `summarize(visible)` prop on `Chart` for the zoom sum; `renderTable` prop for "show as table".
- Demo page (`npm run demo`) with every variant in light and dark.
