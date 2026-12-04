# data-ui (agent notes)

`@nettsmed/data-ui`: shared charts, KPI fields and change chips for Nettsmed dashboards. Public repo, consumed as
`github:Nettsmed/data-ui#vX.Y.Z`. Decision: `docs/adr/0001-shared-data-ui-package.md`.

## Invariants

- **No business numbers in components.** No sums, changes, ratios or `direction` computed in `src/`. They arrive as
  props. Axis ticks and geometry are the only maths. Enforced by `test/design.test.ts`.
- **No colour literals in `src`** (and none in `styles/data-ui.css`): colours exist only as the tokens of the contract.
  `grep -rnE "#[0-9a-fA-F]{3,8}|rgba?\(" src` must be empty. Enforced by `test/css.test.ts`.
- **`react` is the only peer dependency.** No Tailwind, no table, no other runtime import.
- A change is toned `success` (good) or `warning` (bad), never danger; arrow and sign always show.

## Work

`npm test`, `npx tsc --noEmit`, `npm run demo`. Update `CHANGELOG.md` for user-facing changes. Tag only after merge.
