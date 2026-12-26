---
status: accepted
date: 2026-12-26
decided-by: Sindre
---
# Shared UI packages live in this repo, one npm package each

⌘K is to be shared by every internal platform, and needs a home. `@nettsmed/data-ui` was consumed from git tags that apps
pinned by hand, and they drifted.

## Decision

- This repo is an npm workspace. Each package in `packages/` has its own version, changelog, workflow and tag
  (`<folder>-vX.Y.Z`), and is published to npm. This replaces ADR 0001 § Where it lives and § Release; the rest of
  ADR 0001 stands.
- `@nettsmed/chat-widget` stays in its own repo. It changes often, runs on customer sites, and moving it gives the apps
  nothing: they get new versions through npm either way. Look at it again if the two keep having to change together.
- The repo keeps its name. It can be renamed later without touching package names.

## Considered

- **One large package:** a fix in one part would give every app a new version of all of it.
- **⌘K inside chat-widget:** cheapest today, but a red chat test would stop a ⌘K fix.
- **A new repo:** the same set-up twice, for one person to look after.
- **Everything in one monorepo, apps included:** the apps have different owners.

## Consequences

- A package's first version is published by a person; after that the merge publishes.
- Git references to this repo made after the move do not install. Older tags and commits do.
