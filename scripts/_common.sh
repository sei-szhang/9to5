# Shared helpers for the scripts in this folder. Sourced, not run.
# Works in Git Bash on Windows, macOS and Linux.
set -euo pipefail

# Repo root = the folder above scripts/, whatever the current directory is.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

step() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
fail() { printf '\033[31mError:\033[0m %s\n' "$*" >&2; exit 1; }

require_node() {
  command -v node >/dev/null 2>&1 || fail "Node.js is not on PATH. Install Node 22 or newer (LTS)."
  command -v npm >/dev/null 2>&1 || fail "npm is not on PATH. It comes with Node.js."
  local major
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -lt 22 ]; then
    fail "Node $(node -v) is too old; 9to5 needs Node 22 or newer. Open a new terminal after installing."
  fi
}

# Runs `npm ci` unless node_modules already matches package-lock.json.
install_deps() {
  if [ "${1:-}" = "force" ] || [ ! -f node_modules/.package-lock.json ] ||
    [ package-lock.json -nt node_modules/.package-lock.json ]; then
    step "Installing dependencies (npm ci)"
    npm ci
  else
    step "Dependencies are up to date (skipping npm ci; use --clean to force)"
  fi
}
