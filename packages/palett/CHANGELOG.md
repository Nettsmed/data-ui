# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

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
