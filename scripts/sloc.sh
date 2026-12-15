#!/usr/bin/env bash
# Counts source lines of code (no blank lines, no comments) by area and by src module.
#
#   scripts/sloc.sh           table
#   scripts/sloc.sh --json    JSON
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

require_node
[ -d node_modules/typescript ] || install_deps
node tools/sloc.mjs "$@"
