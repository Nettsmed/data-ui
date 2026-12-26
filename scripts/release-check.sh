#!/usr/bin/env bash
# Usage: scripts/release-check.sh <package-name> <version>
# Prints one of three answers and exits 0:
#   "already published"  name@version is on the npm registry
#   "not published"      the package is on npm, this version is not
#   "not on npm yet"     the package itself is unknown to npm. Its first version is published by hand, because npm
#                        cannot set a trusted publisher for a package that does not exist.
# Exits 1 on any other error (network, auth), so a flaky lookup never turns into a publish.
# When GITHUB_OUTPUT is set it also writes `state=published|unpublished|new`.
set -uo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <package-name> <version>" >&2
  exit 2
fi
NAME="$1"
VERSION="$2"

emit() {
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "state=$1" >> "$GITHUB_OUTPUT"
  return 0
}

# This version is not there: is the package itself?
missing() {
  if npm view "$NAME" name >/dev/null 2>"$ERR"; then
    echo "not published: ${NAME}@${VERSION}"
    emit unpublished
    exit 0
  fi
  if grep -q "E404" "$ERR"; then
    echo "not on npm yet: ${NAME}"
    emit new
    exit 0
  fi
  echo "npm view failed: $(cat "$ERR")" >&2
  exit 1
}

ERR="$(mktemp)"
trap 'rm -f "$ERR"' EXIT

# The version comes from stdout only; stderr (npm warnings, errors) is kept apart.
if OUT="$(npm view "${NAME}@${VERSION}" version 2>"$ERR")"; then
  if [ "$OUT" = "$VERSION" ]; then
    echo "already published: ${NAME}@${VERSION}"
    emit published
    exit 0
  fi
  # npm view exits 0 with empty output when no version matches
  [ -z "$OUT" ] && missing
  echo "unexpected npm view output: $OUT" >&2
  exit 1
fi

grep -q "E404" "$ERR" && missing
echo "npm view failed: $(cat "$ERR")" >&2
exit 1
