# data-ui (agent notes)

`@nettsmed/data-ui`: shared charts, KPI fields and change chips for Nettsmed dashboards. Public repo, consumed as
`github:Nettsmed/data-ui#vX.Y.Z`. Decision: `docs/adr/0001-shared-data-ui-package.md`.

## Invariants

- **No business numbers in components.** No sums, changes, ratios or `direction` computed in `src/`. They arrive as
  props. Axis ticks and geometry are the only maths. Enforced by `test/design.test.ts`.
- **No colour literals in `src`** (and none in `styles/data-ui.css`): colours exist only as the tokens of the contract.
  Only `color-mix()` of contract tokens and the system colour `Canvas` are allowed. Enforced by
  `test/colours.test.ts`, which scans `src/**/*.ts(x)` and the stylesheet.
- **`react` is the only peer dependency of the components.** No Tailwind, no table, no other runtime import.
  `src/invariants/` is test-only (vitest, optional peer; `fixtures/bad/*` must keep failing: `test/invariants.test.ts`).
- A change is toned `success` (good) or `warning` (bad), never danger; arrow and sign always show.

## Work

`npm test`, `npx tsc --noEmit`, `npm run demo`. Update `CHANGELOG.md` for user-facing changes. Tag only after merge.
