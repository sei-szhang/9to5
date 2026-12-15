#!/usr/bin/env bash
# Installs dependencies and builds dist/9to5.html.
#
#   scripts/build.sh            npm ci (only when needed) + npm run build
#   scripts/build.sh --clean    always run npm ci (fresh node_modules)
#   scripts/build.sh --ci       full local CI instead of a plain build (lint, tests, build, ...)
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

clean=""
ci=""
for arg in "$@"; do
  case "$arg" in
    --clean) clean="force" ;;
    --ci) ci="yes" ;;
    -h | --help) sed -n '2,7p' "$0"; exit 0 ;;
    *) fail "Unknown option: $arg (try --help)" ;;
  esac
done

require_node
install_deps "$clean"
if [ -n "$ci" ]; then
  step "Running local CI (npm run ci)"
  npm run ci
else
  step "Building (npm run build)"
  npm run build
fi
step "Done"
echo "Open this file in Chrome: $REPO_ROOT/dist/9to5.html"
