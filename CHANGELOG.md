# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning: [SemVer](https://semver.org/).

## [Unreleased]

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
