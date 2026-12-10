#!/bin/bash
# Prepare the local Superset 6.1 source for the sViewer plugin. Dev only.
# Idempotent: safe to run again.
set -euo pipefail

cd "$(dirname "$0")"

TAG=6.1.0-georchestra-02
REPO=https://github.com/georchestra/superset-core.git

if [ ! -d superset-core/.git ]; then
  git clone --depth 1 --branch "$TAG" "$REPO" superset-core
fi

cd superset-core
# superset-core.patch        : the 2-line plugin registration (what an integrator applies)
# superset-core-devfix.patch : dev-only fixes to the pinned tag (see README)
for patch in ../superset-core.patch ../superset-core-devfix.patch; do
  if git apply --check "$patch" 2>/dev/null; then
    git apply "$patch"
    echo "Applied $patch"
  elif git apply --reverse --check "$patch" 2>/dev/null; then
    echo "Already applied: $patch"
  else
    echo "$patch does not apply cleanly to $TAG: update it." >&2
    exit 1
  fi
done
