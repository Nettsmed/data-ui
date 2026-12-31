# @nettsmed/palett (agent notes)

One ⌘K for every app. The root `AGENTS.md` holds what applies to every package. Paths here are relative to this folder.
Prop names and visible text are Norwegian, like the AI bar's; docs are English.

## Invariants

- **It never fetches, never decides access, and knows no app.** Something only one app needs comes in as data or a prop.
- **The marked row is a key, not a number.** New answers never move it, and it never moves by itself to a row with
  `skriver`. `test/markering.test.tsx`.
- **`react` and `react-dom` are the only runtime imports**, and `palett.css` holds only tokens. `test/css.test.ts`; new required token: also
  `PALETT_TOKENS`, README and a minor version, since every app must define it.
- **«Nylig» only keeps paths on the same site**, and survives blocked storage. `test/nylig.test.ts`.
- The window is drawn in `<body>`: apps mount it in bars that are hidden on a phone. `test/vindu.test.tsx`.
- The window opens in the same tap (`useLayoutEffect`), or iOS leaves the keyboard down.
- Optional props (`startMarkert`, `radMeny`, `radInnhold`, `fotHint`, `onTast`, `vindusnavn`, `telefonBredde`)
  keep today's defaults. Enter must never choose a `skriver` row the app did not ask to mark. `test/utsikt-gaps.test.tsx`.

## Work

`npm test`, `npm run typecheck`, `npm run typecheck:strict`; `npm run screenshots` after a visual change, and look at them.
