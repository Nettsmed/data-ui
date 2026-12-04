# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning: [SemVer](https://semver.org/).

## [Unreleased]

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
