#!/usr/bin/env bash
# ==================================================================
# manual-test-coverage/verify-commits.sh
#
# Walks through every commit on a branch and runs:
#   - typecheck (pnpm typecheck)
#   - lint (pnpm lint)
#   - format:check (pnpm format:check)
#   - test (pnpm -r run test)
#
# Produces a per-commit report and identifies the first failing
# commit for each check type.
#
# Usage:
#   ./manual-test-coverage/verify-commits.sh          # current branch vs main
#   ./manual-test-coverage/verify-commits.sh main
#   ./manual-test-coverage/verify-commits.sh HEAD~10..HEAD
#   ./manual-test-coverage/verify-commits.sh feature-branch
#
# Environment:
#   PNPM_CMD — override pnpm command detection
# ==================================================================
set -uo pipefail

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

PNPM_CMD=$(detect_pnpm)
if [ -z "$PNPM_CMD" ]; then
  echo "Error: pnpm not found. Set PNPM_CMD or install pnpm."
  exit 1
fi
echo "pnpm: $PNPM_CMD"

PNPM_DIR=$(dirname "$PNPM_CMD" 2>/dev/null || echo "")
if [ -n "$PNPM_DIR" ] && [ -d "$PNPM_DIR" ]; then
  export PATH="$PNPM_DIR:$PATH"
fi

export CI=true

# ---- Config ----
RANGE_REF="${1:-main}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
RESULTS_FILE="$SCRIPT_DIR/verify-report.txt"
DETAIL_FILE="$SCRIPT_DIR/verify-detail.txt"
TIMESTAMP=$(date -u '+%Y-%m-%d %H:%M:%S UTC')

cd "$PROJECT_DIR"

# ---- Parse range ----
if [[ "$RANGE_REF" =~ \.\. ]]; then
  RANGE="$RANGE_REF"
  BRANCH_NAME="$RANGE_REF"
else
  if ! git rev-parse --verify "$RANGE_REF" >/dev/null 2>&1; then
    echo "Error: ref '$RANGE_REF' not found"
    exit 1
  fi
  RANGE="$RANGE_REF"
  BRANCH_NAME="$RANGE_REF"
fi

# ---- Save original position ----
ORIGINAL_BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "HEAD")
ORIGINAL_COMMIT=$(git rev-parse HEAD)

cleanup() {
  local rv=$?
  git stash pop --quiet 2>/dev/null || true
  git stash drop --quiet 2>/dev/null || true
  if git rev-parse --verify "$ORIGINAL_BRANCH" >/dev/null 2>&1; then
    git checkout --quiet "$ORIGINAL_BRANCH" 2>/dev/null || true
  else
    git checkout --quiet "$ORIGINAL_COMMIT" 2>/dev/null || true
  fi
  exit $rv
}
trap cleanup EXIT INT TERM

git stash push --include-untracked --quiet 2>/dev/null || true

# ---- Collect commits (oldest first) ----
mapfile -t HASHES < <(git log --reverse --format="%H" "$RANGE") || exit 1
mapfile -t SUBJECTS < <(git log --reverse --format="%s" "$RANGE") || exit 1
total=${#HASHES[@]}

if [ "$total" -eq 0 ]; then
  echo "No commits found in range '$RANGE_REF'"
  exit 1
fi

echo ""
echo "=== Verifying $total commits on '$BRANCH_NAME' ==="
echo "Checks: typecheck + lint + format:check + test (with coverage)"

# ---- Write report header ----
{
  echo "Commit Verification Report"
  echo "=========================="
  echo "Range        : $RANGE"
  echo "Total commits: $total"
  echo "Generated    : $TIMESTAMP"
  echo "pnpm         : $PNPM_CMD"
  echo ""
  echo "Legend: . = pass, F = fail, S = skip, ! = error"
  echo ""
  echo "--- Per-Commit Results ---"
  echo ""
printf "%-8s %-4s %-4s %-6s %-6s %-8s %-8s  %s\n" "Commit" "Type" "Lint" "Fmt" "Tests" "BE-Cov" "WE-Cov" "Subject"
printf "%-8s %-4s %-4s %-6s %-6s %-8s %-8s  %s\n" "--------" "----" "----" "------" "-----" "-------" "-------" "-------"
} > "$RESULTS_FILE"

> "$DETAIL_FILE"

# ---- Track first failure per check ----
first_fail_typecheck=""
first_fail_lint=""
first_fail_format=""
first_fail_test=""

typecheck_ok=0; typecheck_fail=0
lint_ok=0; lint_fail=0
format_ok=0; format_fail=0
test_ok=0; test_fail=0

# ---- Checkout first commit and install deps ----
first_hash="${HASHES[0]}"
git checkout --quiet --force "$first_hash"

echo "  Installing dependencies..." >&2
$PNPM_CMD install --frozen-lockfile 2>/dev/null || \
  $PNPM_CMD install --no-frozen-lockfile 2>/dev/null || true

# ---- Helper: check if a script exists in root package.json ----
script_exists() {
  local script="$1"
  if [ -f "package.json" ]; then
    grep -q "\"$script\"" package.json 2>/dev/null && return 0
  fi
  return 1
}

# ---- Main loop ----
for ((i = 0; i < total; i++)); do
  hash="${HASHES[$i]}"
  subject="${SUBJECTS[$i]}"
  short="${hash:0:8}"
  num=$((i + 1))
  test_exit=0

  if [ "$(git rev-parse HEAD)" != "$hash" ]; then
    rm -rf apps/*/dist packages/*/dist coverage/ .turbo/ 2>/dev/null || true
    git reset --hard HEAD 2>/dev/null || true
    git clean -fd --exclude=node_modules 2>/dev/null || true
    git checkout --quiet --force "$hash" 2>/dev/null || {
      echo "  [$num/$total] $short: CHECKOUT FAILED"
      {
        printf "%-8s %-4s %-4s %-6s %-6s  %s\n" "$short" "ERR" "ERR" "ERR" "ERR" "checkout failed"
      } >> "$RESULTS_FILE"
      continue
    }
  fi

  # Reinstall if package manifest changed
  if [ "$i" -gt 0 ]; then
    if ! git diff HEAD~1 --quiet -- "**/package.json" "pnpm-lock.yaml" 2>/dev/null; then
      $PNPM_CMD install --frozen-lockfile 2>/dev/null || \
        $PNPM_CMD install --no-frozen-lockfile 2>/dev/null || true
    fi
  fi

  header="--- [$num/$total] $short: $subject ---"
  echo "$header" >&2
  echo "" >> "$DETAIL_FILE"
  echo "$header" >> "$DETAIL_FILE"

  # ---- typecheck ----
  tc_status="."
  if script_exists "typecheck"; then
    tc_output=$(timeout 180 $PNPM_CMD typecheck 2>&1) || tc_status="F"
    tc_clean=$(echo "$tc_output" | sed 's/\x1b\[[0-9;]*m//g')
    echo "  [typecheck] $tc_status" >> "$DETAIL_FILE"
    if [ "$tc_status" = "F" ]; then
      echo "$tc_clean" | tail -20 >> "$DETAIL_FILE"
      typecheck_fail=$((typecheck_fail + 1))
      [ -z "$first_fail_typecheck" ] && first_fail_typecheck="$short - $subject"
    else
      typecheck_ok=$((typecheck_ok + 1))
    fi
  else
    tc_status="S"
    echo "  [typecheck] S (no script)" >> "$DETAIL_FILE"
  fi

  # ---- lint ----
  lint_status="."
  if script_exists "lint"; then
    lint_output=$(timeout 180 $PNPM_CMD lint 2>&1) || lint_status="F"
    lint_clean=$(echo "$lint_output" | sed 's/\x1b\[[0-9;]*m//g')
    echo "  [lint] $lint_status" >> "$DETAIL_FILE"
    if [ "$lint_status" = "F" ]; then
      echo "$lint_clean" | tail -20 >> "$DETAIL_FILE"
      lint_fail=$((lint_fail + 1))
      [ -z "$first_fail_lint" ] && first_fail_lint="$short - $subject"
    else
      lint_ok=$((lint_ok + 1))
    fi
  else
    lint_status="S"
    echo "  [lint] S (no script)" >> "$DETAIL_FILE"
  fi

  # ---- format:check ----
  fmt_status="."
  if script_exists "format:check"; then
    fmt_output=$(timeout 180 $PNPM_CMD format:check 2>&1) || fmt_status="F"
    fmt_clean=$(echo "$fmt_output" | sed 's/\x1b\[[0-9;]*m//g')
    echo "  [format:check] $fmt_status" >> "$DETAIL_FILE"
    if [ "$fmt_status" = "F" ]; then
      echo "$fmt_clean" | tail -10 >> "$DETAIL_FILE"
      format_fail=$((format_fail + 1))
      [ -z "$first_fail_format" ] && first_fail_format="$short - $subject"
    else
      format_ok=$((format_ok + 1))
    fi
  else
    fmt_status="S"
    echo "  [format:check] S (no script)" >> "$DETAIL_FILE"
  fi

  # ---- test with coverage ----
  test_status="."
  be_cov="N/A"; we_cov="N/A"
  be_info=""; we_info=""
  test_files=0; tests_passed=0
  be_fail=0; we_fail=0

  run_pkg_test() {
    local pkg_filter="$1" pkg_label="$2"
    local raw_out raw_exit raw_clean

    raw_out=$(timeout 300 $PNPM_CMD --filter "$pkg_filter" exec vitest run --coverage 2>&1); raw_exit=$?
    raw_clean=$(echo "$raw_out" | sed 's/\x1b\[[0-9;]*m//g')

    # Retry without --coverage if provider missing
    if echo "$raw_clean" | grep -qiE "(coverage provider.*not installed|@vitest/coverage)"; then
      raw_out=$(timeout 300 $PNPM_CMD --filter "$pkg_filter" exec vitest run 2>&1); raw_exit=$?
      raw_clean=$(echo "$raw_out" | sed 's/\x1b\[[0-9;]*m//g')
    fi

    # Parse test counts
    local tf tp tfail
    tf=$(echo "$raw_clean" | grep -oP 'Test Files\s+\K\d+(?=\s+passed)' | head -1)
    tp=$(echo "$raw_clean" | grep -oP 'Tests\s+\K\d+(?=\s+passed)' | head -1)
    tfail=$(echo "$raw_clean" | grep -oP 'Tests\s+\K\d+(?=\s+failed)' | head -1)
    tfail=${tfail:-0}
    test_files=$((test_files + ${tf:-0}))
    tests_passed=$((tests_passed + ${tp:-0}))

    # Determine failure type
    local is_real_fail=0
    if [ "$raw_exit" -ne 0 ]; then
      if [ "$tfail" -gt 0 ]; then
        is_real_fail=1
      elif ! echo "$raw_clean" | grep -qiE "(does not meet|coverage.*threshold)"; then
        is_real_fail=1
      fi
    fi

    # Parse coverage from output (if present)
    local cov_line pkg_cov
    cov_line=$(echo "$raw_clean" | grep "^All files" | head -1)
    pkg_cov=""
    if [ -n "$cov_line" ]; then
      local s
      s=$(echo "$cov_line" | awk -F'|' '{gsub(/[[:space:]]/, "", $2); print $2}')
      pkg_cov="${s:-0}%"
    fi

    # Assign results
    if [ "$pkg_label" = "BE" ]; then
      be_cov="${pkg_cov:-ERR}"
      be_info="be:pass=${tp:-0} fail=${tfail}"
    else
      we_cov="${pkg_cov:-ERR}"
      we_info="we:pass=${tp:-0} fail=${tfail}"
    fi

    if [ "$is_real_fail" -ne 0 ]; then
      echo "  [$pkg_label] F (${tfail} failed, exit=$raw_exit)" >> "$DETAIL_FILE"
      return 1
    fi
    echo "  [$pkg_label] ." >> "$DETAIL_FILE"
    return 0
  }

  if script_exists "test"; then
    if [ -f "packages/backend/package.json" ]; then
      run_pkg_test "@image-hub/backend" "BE" || be_fail=1
    fi
    if [ -f "apps/web/package.json" ]; then
      run_pkg_test "@app/web" "WE" || we_fail=1
    fi

    if [ "$be_fail" -ne 0 ] || [ "$we_fail" -ne 0 ]; then
      test_status="F"
      test_fail=$((test_fail + 1))
      [ -z "$first_fail_test" ] && first_fail_test="$short - $subject"
    else
      test_ok=$((test_ok + 1))
    fi
    echo "  [test] $test_status ($be_info $we_info)" >> "$DETAIL_FILE"
    echo "  Test Files: ${test_files} | Tests: ${tests_passed} | BE-Cov: ${be_cov} | WE-Cov: ${we_cov}" >> "$DETAIL_FILE"
  else
    test_status="S"
    echo "  [test] S (no test script)" >> "$DETAIL_FILE"
  fi

  # Print compact status
  printf "  [%2d/%d] %s  %s %s %s %s  %-8s %-8s  %s\n" \
    "$num" "$total" "$short" \
    "$tc_status" "$lint_status" "$fmt_status" "$test_status" \
    "$be_cov" "$we_cov" \
    "${subject:0:48}"

  # Write to report
  {
    printf "%-8s %-4s %-4s %-6s %-6s %-8s %-8s  %s\n" \
      "$short" "$tc_status" "$lint_status" "$fmt_status" "$test_status" \
      "$be_cov" "$we_cov" "${subject:0:55}"
  } >> "$RESULTS_FILE"

  # Clean artifacts between commits
  rm -rf apps/*/dist packages/*/dist coverage/ .turbo/ 2>/dev/null || true
done

# ---- Summary ----
{
  echo ""
  echo "============================================"
  echo "SUMMARY"
  echo "============================================"
  echo ""
  printf "%-20s %6s %6s %7s\n" "Check" "Pass" "Fail" "Rate"
  printf "%-20s %6s %6s %7s\n" "--------------------" "------" "------" "-------"

  if [ "$total" -gt 0 ]; then
    tc_rate=$(awk "BEGIN { printf \"%.1f\", $typecheck_ok * 100 / $total }" 2>/dev/null)
    printf "%-20s %6d %6d %6.1f%%\n" "typecheck" "$typecheck_ok" "$typecheck_fail" "${tc_rate:-0}"
    lint_rate=$(awk "BEGIN { printf \"%.1f\", $lint_ok * 100 / $total }" 2>/dev/null)
    printf "%-20s %6d %6d %6.1f%%\n" "lint" "$lint_ok" "$lint_fail" "${lint_rate:-0}"
    fmt_rate=$(awk "BEGIN { printf \"%.1f\", $format_ok * 100 / $total }" 2>/dev/null)
    printf "%-20s %6d %6d %6.1f%%\n" "format:check" "$format_ok" "$format_fail" "${fmt_rate:-0}"
    test_rate=$(awk "BEGIN { printf \"%.1f\", $test_ok * 100 / $total }" 2>/dev/null)
    printf "%-20s %6d %6d %6.1f%%\n" "test" "$test_ok" "$test_fail" "${test_rate:-0}"
  fi

  echo ""
  echo "--- First Failure Per Check ---"
  echo "  typecheck   : ${first_fail_typecheck:-none}"
  echo "  lint        : ${first_fail_lint:-none}"
  echo "  format:check: ${first_fail_format:-none}"
  echo "  test        : ${first_fail_test:-none}"
  echo ""
  echo "Results: $RESULTS_FILE"
  echo "Detail:  $DETAIL_FILE"
} | tee -a "$RESULTS_FILE"
