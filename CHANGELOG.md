# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning: [SemVer](https://semver.org/).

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
