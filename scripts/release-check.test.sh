#!/usr/bin/env bash
# Tests scripts/release-check.sh against a fake `npm` first on PATH.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
BIN="$(mktemp -d)"
trap 'rm -rf "$BIN"' EXIT
# $2 is `pkg@1.0.0` when a version is asked for and `pkg` when the package itself is.
cat > "$BIN/npm" <<'FAKE'
#!/usr/bin/env bash
gone() { echo "npm error code E404" >&2; exit 1; }
case "$FAKE_CASE:$2" in
  warn:pkg@*) echo 'npm warn Unknown user config "always-auth"' >&2; echo "1.0.0" ;;
  new-version:pkg@*) gone ;;
  new-version-empty:pkg@*) exit 0 ;;
  new-version:pkg|new-version-empty:pkg) echo "pkg" ;;
  new-package:*) gone ;;
  e500:*) echo "npm error code E500" >&2; exit 1 ;;
  late-e500:pkg@*) gone ;;
  late-e500:pkg) echo "npm error code E500" >&2; exit 1 ;;
  other:pkg@*) echo "2.0.0" ;;
esac
FAKE
chmod +x "$BIN/npm"

FAIL=0
run() { # case expected-exit expected-text expected-state
  local out code state
  : > "$BIN/output"
  out="$(FAKE_CASE="$1" GITHUB_OUTPUT="$BIN/output" PATH="$BIN:$PATH" bash "$HERE/release-check.sh" pkg 1.0.0 2>&1)"; code=$?
  state="$(cat "$BIN/output")"
  if [ "$code" = "$2" ] && echo "$out" | grep -q "$3" && [ "$state" = "$4" ]; then
    echo "ok   $1"
  else
    echo "FAIL $1 (exit $code, $state): $out"; FAIL=1
  fi
}
run warn 0 "already published" "state=published"
run new-version 0 "not published" "state=unpublished"
run new-version-empty 0 "not published" "state=unpublished"
run new-package 0 "not on npm yet" "state=new"
run e500 1 "npm view failed" ""
run late-e500 1 "npm view failed" ""
run other 1 "unexpected npm view output" ""
exit "$FAIL"
