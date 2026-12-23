#!/usr/bin/env bash
# boundary.sh - a pack may only add or change its owned paths plus the core extension points.
# Renders the workspace and each pack with identical answers, then diffs the file sets and contents.
# Usage: COPIER="uvx copier" tests/boundary.sh    (COPIER defaults to `copier`)
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
if [ -n "${COPIER:-}" ]; then read -r -a copier <<<"$COPIER"; else copier=(copier); fi
answers="${ANSWERS:-tests/answers/default-service.yml}"
tmp=$(mktemp -d "${TMPDIR:-/tmp}/vibe-boundary.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

render() { # render <dir> <extra copier args...>
  local dir=$1; shift
  "${copier[@]}" copy --trust --defaults --vcs-ref HEAD --data-file "$answers" "$@" "$root" "$dir" >/dev/null
}

# Identical answers except kind; the workspace validator forces with_playwright=false, whose files are all pack-owned.
render "$tmp/base" --data kind=workspace --data with_playwright=false
violations=0
for kind in service web rust-cli python-ml flutter godot; do
  if [ "$kind" = web ]; then
    render "$tmp/$kind" --data "kind=$kind"
  else
    render "$tmp/$kind" --data "kind=$kind" --data with_playwright=false
  fi
  echo "== $kind vs workspace =="
  while IFS= read -r rel; do
    owned=0
    while IFS= read -r glob; do case "$rel" in $glob) owned=1; break ;; esac; done < "tests/packs/$kind.txt"
    if [ "$owned" = 0 ]; then echo "VIOLATION extra: $rel"; violations=$((violations + 1)); fi
  done < <(cd "$tmp/$kind" && find . -type f | sed 's|^\./||' | sort | while IFS= read -r f; do [ -e "$tmp/base/$f" ] || echo "$f"; done)
  while IFS= read -r rel; do
    cmp -s "$tmp/base/$rel" "$tmp/$kind/$rel" && continue
    allowed=0
    while IFS= read -r glob; do case "$rel" in $glob) allowed=1; break ;; esac; done < tests/packs/core-extension-points.txt
    if [ "$allowed" = 0 ]; then echo "VIOLATION changed: $rel"; violations=$((violations + 1)); fi
  done < <(cd "$tmp/$kind" && find . -type f | sed 's|^\./||' | sort | while IFS= read -r f; do [ -e "$tmp/base/$f" ] && echo "$f"; done)
done
if [ "$violations" -gt 0 ]; then echo "boundary: $violations violation(s)"; exit 1; fi
echo "boundary: OK"
