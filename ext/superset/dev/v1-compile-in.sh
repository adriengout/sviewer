#!/bin/bash
# V1 compile-in check (DECISIONS.md §2c): does the packed plugin compile into a
# Superset 6.x frontend as a native (built-in) chart? Dev only. Runs on the
# host (Node 22, npm 10); no Docker, no Superset backend.
#
# Steps:
#   1. build the package entry (esm/ + .d.ts) and `npm pack` it
#   2. clean checkout of the pinned Superset tag (git worktree of dev/superset-core)
#   3. devfix patch + the MainPreset registration from superset-core.patch
#   4. install the tarball as a regular dependency (what an integrator does)
#   5. Superset's own type check (`npm run type`, after `plugins:build`) and
#      production build
#   6. the built assets must contain the plugin's code
#
# Usage: dev/v1-compile-in.sh [--clean]
#   --clean   remove the work dir (worktree + node_modules) and exit
# Env: V1_WORK  work dir (default dev/v1-work, gitignored; needs ~10 GB)
set -euo pipefail

DEV="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$DEV")"
WORK="${V1_WORK:-$DEV/v1-work}"
WT="$WORK/superset-core"
SRC="$DEV/superset-core"
TAG=6.1.0-georchestra-02    # keep in step with setup.sh
MARKER='sv:geojson'         # a string only the plugin's code contains

step() { printf '\n=== %s\n' "$*"; }
fail() { printf '\nV1 FAILED: %s\n' "$*" >&2; exit 1; }

if [ "${1:-}" = "--clean" ]; then
  git -C "$SRC" worktree remove --force "$WT" 2>/dev/null || true
  rm -rf "$WORK"
  echo "Removed $WORK"
  exit 0
fi

[ -d "$SRC/.git" ] || fail "$SRC missing: run dev/setup.sh first"
mkdir -p "$WORK"

step "1/6 Pack the plugin"
cd "$ROOT"
npm run --silent build:package
rm -f "$WORK"/superset-plugin-chart-sviewer-*.tgz
TGZ="$WORK/$(npm pack --silent --pack-destination "$WORK")"
echo "$TGZ"
tar -tzf "$TGZ" | grep -q 'package/esm/entries/package.d.ts' || fail "tarball has no esm/ types"

step "2/6 Clean checkout of $TAG"
if [ ! -d "$WT" ]; then
  git -C "$SRC" worktree add --detach "$WT" "$TAG"
else
  # Reset tracked files, drop untracked ones; ignored node_modules are kept
  git -C "$WT" reset --hard -q "$TAG"
  git -C "$WT" clean -fdq
fi

step "3/6 Patches"
cd "$WT"
git apply "$DEV/superset-core-devfix.patch"
# Only the MainPreset part: the dependency comes from the tarball in step 4
git apply --include='superset-frontend/src/*' "$DEV/superset-core.patch"
git diff --stat

step "4/6 Install"
cd "$WT/superset-frontend"
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npm install --no-audit --no-fund "$TGZ"
node -e "require.resolve('superset-plugin-chart-sviewer/package.json')" \
  || fail "plugin not resolvable from superset-frontend"

step "5/6 Type check + production build"
# Superset's tsconfig uses project references: its packages' lib/ must exist first
npm run plugins:build || fail "Superset packages build"
npm run type || fail "Superset type check"
npm run build || fail "Superset production build"

step "6/6 Plugin code in the built assets"
ASSETS="$WT/superset/static/assets"
grep -rlF --include='*.js' "$MARKER" "$ASSETS" | head -3 | grep . \
  || fail "'$MARKER' not found in $ASSETS: plugin not bundled"

printf '\nV1 OK: plugin compiles into Superset %s as a native chart.\n' "$TAG"
