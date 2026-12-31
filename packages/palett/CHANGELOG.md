# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-31

### Added

- Optional props so an app can match Utsikt's ⌘K without forking the package (AR-2168):
  - `startMarkert`: which row is marked for a new answer (`null` = none). A marking the user moved stays.
  - `radMeny`: right-click and long-press menu drawn inside the dialog (keys stay in the menu; focus returns to the field).
  - `radInnhold`: custom row body; marking, clicks and roles stay with the package.
  - `fotHint`: foot hint from the marked row.
  - `onTast`: app key handler (e.g. Tab) before the package's own.
  - `tekster.vindusnavn`: dialog accessible name, separate from the phone heading (`tittel`).
  - `telefonBredde`: phone layout below this width in CSS pixels (default 640; Utsikt uses 960).

## [0.2.1] - 2026-12-27

### Fixed

- A key pressed in the window but outside the search field no longer reaches the page's own one-key shortcuts. The window now
  has a written `role="dialog"`, which is what the apps look for (AR-1834).

## [0.2.0] - 2026-12-26

### Added

- Enter before the answer has come opens the first hit when it comes, never a row that writes. `foreldet` tells the palette that
  the rows standing are from the previous search, so Enter waits for the new ones too.

### Fixed

- On a Mac, Ctrl+K in a text field deletes the rest of the line again. ⌘K opens the palette as before.

## [0.1.0] - 2026-12-26

### Added

- `Palett`: the ⌘K window with keys, marking, groups, «+ n flere», context mark, row shortcuts and the states loading, error and
  no hits. A dialog on desktop, a full page on a phone. Native `<dialog>`, no dependency but React and React DOM (AR-1779).
- `ranger` and `poeng` (any word order, one typo), `lagNylig` and `nyligGruppe`, `usePalettSnarvei`, `useModifikator`.
- `@nettsmed/palett/kontrakt-test`: fails an app that lacks a token or draws its own ⌘K.
