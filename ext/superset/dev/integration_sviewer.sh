#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

SV=sviewer/ext/superset
PL=superset-core/superset-frontend/plugins/plugin-chart-sviewer

mkdir -p "$PL"
rm -rf "$PL/src"
cp -r "$SV/src" "$PL/src"
cp "$SV/superset-package.json" "$PL/package.json"

# package.json + MainPreset.ts, seulement si ce n'est pas déjà fait
if ! grep -q 'superset-plugin-chart-sviewer' superset-core/superset-frontend/package.json; then
  git -C superset-core apply ../sviewer/ext/superset/dev/superset-core.patch
fi

(cd superset-core/superset-frontend && npx npm@10 install)
make -C superset-core -f Makefile-geor docker-build IMAGE=repo.geobretagne.fr/superset:6.1-georchestra-02