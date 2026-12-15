#!/usr/bin/env bash
# Runs the unit tests.
#
#   scripts/test.sh               unit tests
#   scripts/test.sh --coverage    unit tests with coverage (report in coverage/index.html)
#   scripts/test.sh --perf        performance budget tests
#   scripts/test.sh --all         unit tests with coverage, then performance tests
#   scripts/test.sh -- <args>     passes <args> to Vitest, e.g. a file name filter
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

mode="unit"
extra=()
while [ $# -gt 0 ]; do
  case "$1" in
    --coverage) mode="coverage" ;;
    --perf) mode="perf" ;;
    --all) mode="all" ;;
    --) shift; extra=("$@"); break ;;
    -h | --help) sed -n '2,8p' "$0"; exit 0 ;;
    *) fail "Unknown option: $1 (try --help)" ;;
  esac
  shift
done

require_node
install_deps
case "$mode" in
  unit) step "Unit tests"; npx vitest run --project unit "${extra[@]}" ;;
  coverage) step "Unit tests with coverage"; npx vitest run --project unit --coverage "${extra[@]}" ;;
  perf) step "Performance tests"; npx vitest run --project perf "${extra[@]}" ;;
  all)
    step "Unit tests with coverage"; npx vitest run --project unit --coverage
    step "Performance tests"; npx vitest run --project perf
    ;;
esac
