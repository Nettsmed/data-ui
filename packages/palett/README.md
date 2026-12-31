# @nettsmed/palett

One ⌘K for every Nettsmed app. The package owns the window, the keys, the marking, the ranking and «Nylig». The app owns
where the hits come from, what the user may see, what a row does, and its colours.

![Desktop](https://raw.githubusercontent.com/Nettsmed/data-ui/main/packages/palett/docs/screenshots/nettsmed-treff-1440.png)

On a phone the palette fills the screen, with the field above the keyboard.

## Install

```sh
npm install @nettsmed/palett
```

The package ships TypeScript source. In Next.js add it to `transpilePackages`, and import the stylesheet once:

```css
@import "@nettsmed/palett/palett.css";
```

```tsx
"use client";
import { Palett, lagNylig, nyligGruppe, ranger, useModifikator, usePalettSnarvei } from "@nettsmed/palett";

const [apen, setApen] = useState(false);
const [sporring, setSporring] = useState("");
usePalettSnarvei(() => setApen((a) => !a));

<Palett
  apen={apen}
  onApenEndre={setApen}
  sporring={sporring}
  onSporringEndre={setSporring}
  grupper={[{ id: "sider", tittel: "Sider", rader: ranger(sider, sporring, (s) => s) }]}
  onVelg={(rad, { nyFane }) => { /* open or act, then setApen(false) */ }}
/>
```

It is drawn as a native modal `<dialog>` in `<body>`, so it does not matter where you mount it, and the tokens are read from
`:root` or `body`. The rest of the page is inert while it is open: close it before opening another window or menu, and show
a failure with `feil`, since a toast would lie under it.

## A row

`{ id, tittel, href }`, and optionally `undertekst`, `merke` (a finished figure or status), `ikon` (a name the app draws with
the `ikon` prop), `merknad`, `snarvei`, `ekstern`, and:

- `modEnter`: ⌘/Ctrl + Enter chooses this row whichever is marked. The text says so in the foot.
- `skriver`: choosing it writes something. The marking never moves to such a row by itself.

An action has `href: "#"` and is carried out by the app in `onVelg`. A group shows five rows and then «+ n flere»; `utenTak`
shows all, and `totalt` with `flereHref` gives «Se alle N».

## Optional hooks (Utsikt and similar)

All of these are optional; omit them and behaviour is unchanged from 0.2.x.

| Prop | What it does |
|---|---|
| `startMarkert(elementer)` | Key of the row marked for a new answer (`elementNokkel`), or `null` for none. A marking the user moved stays. |
| `radMeny(rad)` | Menu for right-click and long press, drawn **inside** the dialog. Return `null` for no menu. |
| `radInnhold(rad)` | Custom row body; the package still owns marking, clicks and roles. |
| `fotHint(rad)` | Foot hint from the marked row (count on the right stays). |
| `onTast(ev)` | Return `true` when the app handled the key (e.g. Tab). |
| `tekster.vindusnavn` | Dialog `aria-label`. Phone heading stays `tekster.tittel`. |
| `telefonBredde` | Phone page below this width in CSS pixels (default `640`). Pass `960` for 60rem. |

Enter never chooses a `skriver` row through the package's own default marking after a moved mark disappears; only `startMarkert`
(or the user) can put the mark on such a row.

## Answers from a server

Set `laster` from the first key press, waiting time included. Enter then waits and opens the first hit when it comes, as long as
no row stands. If the rows of the previous search stay while you fetch, set `foreldet` as well, or Enter opens one of those.

## Ranking

`ranger(items, query, text)` and `poeng` are pure and also exported from `@nettsmed/palett/rangering` for servers. Every word
must match, in any order. One typo is forgiven in words of four letters or more, below every exact hit.

## «Nylig»

`lagNylig({ nokkel })` gives `les`, `registrer` and `tom`, kept in the browser. The app decides what is remembered: **never
names of members or other persons**. Use one key per user, and call `tom()` at sign-out.

## Token contract

`palett.css` reads these and defines none.

| Token | Used for |
|---|---|
| `--ink-strong`, `--ink-muted` | text, icons |
| `--line`, `--line-strong` | borders |
| `--primary` | focus, and the marked row when `--palett-markert` is missing |
| `--warning`, `--danger` | a note on a row, a failed search |
| `--palett-flate` | the window's background |
| `--palett-overlay` | over the page behind |
| `--palett-markert`, `--palett-skygge`, `--palett-radius` | optional |

## The contract test

Wire it once per app, so ⌘K stays shared:

```ts
import { palettKontrakt } from "@nettsmed/palett/kontrakt-test";
palettKontrakt({ ui: ["app", "components"], css: ["app/globals.css"] });
```

It fails when a token is missing or a file draws its own search dialog. `likeIder(grupper)` finds row ids used twice. In jsdom
the dialog opens without `showModal`, so apps can test it with Testing Library as is.

## Development

`npm ci` in the repo root, then here: `npm test`, `npm run typecheck`, `npm run demo` (http://127.0.0.1:5174) and
`npm run screenshots`, which also checks focus, keys and layout in a real browser.
