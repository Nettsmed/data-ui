#!/usr/bin/env bash
# Usage: scripts/publish.sh <folder in packages/>
# Publishes the package when its version is not on npm, and tags the commit `<folder>-vX.Y.Z`. Run by CI on main only,
# after the package's own checks. A package npm does not know yet is skipped with a notice, never a red run.
set -euo pipefail
FOLDER="$1"
DIR="packages/$FOLDER"
NAME="$(node -p "require('./$DIR/package.json').name")"
VERSION="$(node -p "require('./$DIR/package.json').version")"

if ! grep -qF "## [$VERSION]" "$DIR/CHANGELOG.md"; then
  echo "::error::$DIR/CHANGELOG.md has no heading for $VERSION"
  exit 1
fi

ANSWER="$(bash scripts/release-check.sh "$NAME" "$VERSION")"
echo "$ANSWER"
case "$ANSWER" in
  "not on npm yet"*)
    echo "::notice::$NAME is not on npm yet. Publish the first version by hand: README § First release of a package."
    exit 0
    ;;
  "not published"*) npm publish --provenance --access public --workspace "$DIR" ;;
esac

TAG="$FOLDER-v$VERSION"
if git ls-remote --exit-code --tags origin "refs/tags/$TAG" >/dev/null; then
  echo "tag $TAG already exists"
else
  git tag "$TAG"
  git push origin "refs/tags/$TAG"
fi
