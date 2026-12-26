# Nettsmed's shared UI packages

One repo, several npm packages. Each has its own version, changelog and release.

| Package | What | Docs |
|---|---|---|
| [`@nettsmed/data-ui`](packages/data-ui) | Charts, KPI fields and change chips | [README](packages/data-ui/README.md) |
| [`@nettsmed/palett`](packages/palett) | ⌘K: window, keys, ranking and «Nylig» | [README](packages/palett/README.md) |

The chat and the AI bar are in [`Nettsmed/chat-widget`](https://github.com/Nettsmed/chat-widget). Why the packages live
here: [ADR 0002](docs/adr/0002-several-packages-in-this-repo.md).

## Work

```sh
npm ci              # once, in the repo root
npm run typecheck   # every package
npm test            # every package
```

Demos and screenshots are run in the package's own folder.

## Release

Bump `version` and move the notes in the package's `CHANGELOG.md` under that version, in the same PR as the change. The
merge to `main` runs the package's workflow: checks, then publish to npm, then the tag `<folder>-vX.Y.Z`. A version that
is on npm already is left alone. Apps get the new version as a Dependabot pull request.

### First release of a package

npm cannot set a trusted publisher for a package that does not exist, so a person does this once per package:

1. On `main`, logged in to npm as a member of `nettsmed`:

   ```sh
   npm publish --workspace packages/<folder> --access public
   ```

2. On npmjs.com, the package's Settings → Trusted Publisher → GitHub Actions: organization `Nettsmed`, repository
   `data-ui`, workflow filename `<folder>.yml`, environment `npm-publish`. Under Allowed actions, tick `npm publish`: without
   it the workflow may only stage a version, and each one waits for a person.
3. In this repo's settings, once: an environment `npm-publish` that only allows the branch `main`.
4. Merge a new version of the package within two days. npm drops a trusted publisher that has not published by then, and it
   must be deleted and made again ([npm docs](https://docs.npmjs.com/trusted-publishers)).

Until step 1 is done, the workflow skips the package with a notice and stays green.

### A new package

Copy `.github/workflows/data-ui.yml` to `<folder>.yml` and change the folder name. One file per package is on purpose:
packages must never stop each other.
