# @nettsmed/data-ui

Charts, KPI fields and change chips for Nettsmed dashboards, on one token contract. One package so every app draws
the same chart, the same field and the same change chip. Decision and API: [docs/adr/0001](https://github.com/Nettsmed/data-ui/blob/main/docs/adr/0001-shared-data-ui-package.md).

Components: `Chart`, `ListChart`, `YearChart`, `DetailChart`, `Treemap`, `Sparkline`, `Chip`, `KpiField`, `Legend`
(`YearLegend`, `DetailLegend`, `ListLegend`), and the `axisTicks`/`balanceTicks`/`countTicks` geometry. Formatters: `@nettsmed/data-ui/format`.
Only peer dependency: `react`. No Tailwind. Tables are out of scope.

![Demo at 1440 px, light and dark](docs/screenshots/demo-1440.png)

## Install

```sh
npm install github:Nettsmed/data-ui#v0.4.1
```

Older git tags and commits still install (`github:Nettsmed/data-ui#v0.3.1`); later versions are on npm only.

The package ships TypeScript source, like `@nettsmed/chat-widget`. In Next.js add it to `transpilePackages`:

```ts
// next.config.ts
export default { transpilePackages: ["@nettsmed/data-ui"] };
```

```tsx
import "@nettsmed/data-ui/data-ui.css"; // once, in the global CSS or the root layout
import { Chart, Chip, KpiField, Sparkline } from "@nettsmed/data-ui";
import { kr, signed } from "@nettsmed/data-ui/format";
```

## The rule

**Components compute no business numbers.** Sums, changes, ratios and `direction` arrive as props from the app.
`Chart` takes an optional `summarize(visible)` for the zoom sum (without it the zoom bar shows the months only).
`Chip` takes `direction` as given: the arrow follows the sign, the colour follows `direction` (`--success` good,
`--warning` bad, never danger). "Show as table" is a `renderTable` prop; the package imports no table.
Amounts are in øre; the formatters write kroner.

`ListChart` draws a list's buckets (a status, an ordning, a lokallag, a month) as stacked bars or lines. The app hands
in each point's `values` per series and its `total`, folds the tail into an «Andre» point itself (`folded: true`) and
formats with its own `format(n)`; the chart never folds, sums or sorts. Each bucket is a button, and `onSelect(key,
label)` is where the app turns a pressed bar into its list's filter. The bar is drawn from `values` and labelled with
`total`, so the two must agree. Series take six colours from the contract (`ls0`–`ls5`, then they repeat); keep
`--series-older` and `--series-prior-fill` distinct if a chart has more than four series.

![ListChart at 1440 px, light](docs/screenshots/listchart-1440-light.png)

## Token contract

`data-ui.css` reads these custom properties and defines none. Each repo maps its own tokens to them.

| Token | Used for |
|---|---|
| `--primary` | current series, focus, selected state |
| `--ink-strong`, `--ink`, `--ink-muted` | figures, labels, axis text |
| `--line`, `--line-strong` | grid, hairlines, chip and field borders |
| `--series-current`, `--series-prior-fill`, `--series-prior-line`, `--series-older` | series by age |
| `--success`, `--warning` | change tone for good and bad |
| `--chart-select` | highlighted month behind the series |

Tints (chip and badge backgrounds, hover) are `color-mix()` of these tokens over transparent. Opaque surfaces (tooltip,
KPI strip) use the system colour `Canvas`, so set `color-scheme: dark` on the dark theme.

Mapping example (`@nettsmed/plattform-ui` tokens already use the same names for the first six rows):

```css
:root {
  --series-current: var(--primary);
  --series-prior-fill: var(--line-strong);
  --series-prior-line: var(--line-control);
  --series-older: var(--line-strong);
  --chart-select: var(--primary-soft);
}
```

A full light and dark mapping is in [demo/tokens.css](demo/tokens.css).

## Design invariants

`@nettsmed/data-ui/invariants` exports `designInvariants(config)` for vitest. It registers seven tests (charts, change chip,
change tone, danger, number format, colours, KPI comparison); each fails with `file:line`. Paste
[AGENTS-block.md](AGENTS-block.md) under `### Design invariants` in the repo's `AGENTS.md`, and wire the test:

```ts
// test/design.test.ts
import { designInvariants } from "@nettsmed/data-ui/invariants";

designInvariants({ ui: ["src/components", "src/app"], css: "src/app/globals.css", format: "src/components/format.ts" });
```

`allow` takes file globs or `file:line` per rule id for code that has not migrated yet; keep it short and say why in the PR.
The package proves its own rules: `fixtures/bad/<rule>` must fail that rule and `fixtures/clean` must pass all seven
(`test/invariants.test.ts`). `checkInvariants(config)` returns the findings without registering tests.

## Demo and development

Run `npm ci` in the repo root once, then in `packages/data-ui`:

```sh
npm run demo         # http://127.0.0.1:5173, every variant in light and dark
npm test             # vitest (jsdom): components, ticks, format, design rules, invariants and their fixtures, CSS contract
npx tsc --noEmit
npm run screenshots  # docs/screenshots/ at 1440 and 390 px (needs: npx playwright install chromium, or CHROMIUM_PATH)
```

## Release

SemVer and Keep a Changelog. Bump `version` and the changelog in the PR; the merge publishes and tags
(see the [repo README](https://github.com/Nettsmed/data-ui#release)).
