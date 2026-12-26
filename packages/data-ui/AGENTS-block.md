### Design invariants

Data is drawn by `@nettsmed/data-ui` (npm, source in `Nettsmed/data-ui`). Seven rules are enforced by
`designInvariants()` from `@nettsmed/data-ui/invariants`; a failure reads `file:line`. Never weaken the test to pass:
fix the code, or add the file or `file:line` to `allow` with a reason in the PR.

1. **charts**: only `@nettsmed/data-ui` draws charts. No `recharts`, `chart.js`, `<polyline>` or own `*Chart`/`*Graf` functions.
2. **change-chip**: a change is shown only by `Chip`. No `.delta`, no ▲/▼ text, no own pill.
3. **change-tone**: a change is toned by direction: `success` good, `warning` bad, never `danger`; arrow and sign always show.
4. **danger**: `danger` is only for errors, never for negative numbers.
5. **number-format**: numbers are formatted only in the repo's format file (`toLocaleString`, `Intl.NumberFormat`, `toFixed`).
6. **colours**: colours exist only as tokens. No hex, `rgb()`, named colours or gradients; no `text-transform: uppercase`.
7. **kpi-comparison**: every KPI field has a period and a comparison, or «Ingen sammenligning valgt» (`KpiField` takes
   `when` and `chip`; `chip` may be `<Chip compare={null} … />`).

Wire it once (paths relative to the repo root):

```ts
// test/design.test.ts
import { designInvariants } from "@nettsmed/data-ui/invariants";

designInvariants({
  ui: ["src/components", "src/app"],          // directories (or files) with .ts/.tsx
  css: "src/app/globals.css",                 // the stylesheet; custom-property declarations may hold colour values
  format: "src/components/format.ts",         // the only file that may format numbers
  allow: {                                    // optional, per rule id; file globs or "file:line"
    // charts: ["src/components/LegacyChart.tsx"],
  },
});
```

Rule ids for `allow`: `charts`, `change-chip`, `change-tone`, `danger`, `number-format`, `colours`, `kpi-comparison`.
Needs `vitest` (^3) in the repo. In Next.js add `@nettsmed/data-ui` to `transpilePackages`; vitest reads the TypeScript source as is.
