#!/usr/bin/env bash
# ==================================================================
# manual-test-coverage/run.sh — Full verification on current code
#
# Runs typecheck, lint, format:check, and test across all workspace
# packages. Exits on first failure.
#
# Usage:
#   ./manual-test-coverage/run.sh
#   PNPM_CMD="corepack pnpm" ./manual-test-coverage/run.sh
# ==================================================================
set -euo pipefail

cd "$(cd "$(dirname "$0")/.." && pwd)"

# ---- Detect pnpm ----
detect_pnpm() {
  if [ -n "${PNPM_CMD:-}" ]; then echo "$PNPM_CMD"; return 0; fi
  local mise_pnpm="$HOME/.local/share/mise/installs/pnpm/11.9.0/pnpm"
  if [ -x "$mise_pnpm" ]; then echo "$mise_pnpm"; return 0; fi
  local found
  found=$(find "$HOME/.local/share/mise/installs/pnpm" -name pnpm -type f 2>/dev/null | head -1)
  if [ -n "$found" ] && [ -x "$found" ]; then echo "$found"; return 0; fi
  if command -v corepack &>/dev/null && corepack pnpm --version &>/dev/null; then
    echo "corepack pnpm"; return 0
  fi
  if command -v pnpm &>/dev/null; then echo "pnpm"; return 0; fi
  if command -v rtk &>/dev/null; then echo "rtk npx pnpm"; return 0; fi
  echo ""; return 1
}

PNPM=$(detect_pnpm)
if [ -z "$PNPM" ]; then
  echo "Error: pnpm not found. Set PNPM_CMD or install pnpm."
  exit 1
fi
echo "pnpm: $PNPM"

export CI=true

echo ""
echo "=== 1/4  typecheck ==="
$PNPM typecheck || { echo "FAILED: typecheck"; exit 1; }

echo ""
echo "=== 2/4  lint ==="
$PNPM lint || { echo "FAILED: lint"; exit 1; }

echo ""
echo "=== 3/4  format:check ==="
$PNPM format:check || { echo "FAILED: format:check"; exit 1; }

echo ""
echo "=== 4/4  test (with coverage) ==="
$PNPM -r run test || { echo "FAILED: tests"; exit 1; }

echo ""
echo "========================================"
echo "  All checks passed"
echo "========================================"
