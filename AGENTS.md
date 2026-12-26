# data-ui (agent notes)

Nettsmed's shared UI packages, one folder each in `packages/`, published to npm one by one. **Public repo**: no customer
names, real data, internal URLs or secrets in code, demos, screenshots or commit messages.

| A change in | Goes in | Read first |
|---|---|---|
| A chart, KPI field or change chip | `packages/data-ui` | `packages/data-ui/AGENTS.md` |
| ⌘K | `packages/palett` | `packages/palett/AGENTS.md` |
| The chat or the AI bar | another repo, `Nettsmed/chat-widget` | |

## Invariants

- **A missing feature is added to the package**, never copied into an app.
- **Packages never depend on each other's release.** One workflow file, version, changelog and tag per package.
- **React is the only runtime dependency** (`react`, and `react-dom` for a window; both peers). No Tailwind, icon set or dialog library.
- **Styles read tokens and define none.** Each app maps its own tokens.
- A package never fetches data and never knows an app, a route or a customer.

## Work

`npm ci`, `npm run typecheck`, `npm test` in the root; `bash scripts/release-check.test.sh` when `scripts/` changes.
User-facing changes bump the package's version and changelog in the same PR; the merge releases (README § Release).
Never tag or publish by hand, except a package's very first version. Decisions: `docs/adr/`.
