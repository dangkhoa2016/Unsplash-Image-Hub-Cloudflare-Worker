# Manual Test Coverage

Scripts to verify code quality and test coverage after making changes.

## Quick Start

```bash
# Run all checks (typecheck + lint + test with coverage)
./manual-test-coverage/run.sh
```

## Scripts

### `run.sh` — Full verification on current code

Checks everything on the current state of the repository:

- `pnpm typecheck` — TypeScript type checking
- `pnpm lint` — ESLint
- `pnpm format:check` — Prettier format compliance
- `pnpm -r run test` — Run all tests (backend + frontend)

If any check fails, the script exits with a non-zero code.

### `verify-commits.sh` — Per-commit verification

Walks through every commit on a branch (from oldest to newest) and runs the
same four checks on each commit. Useful when rebasing or before merging to
ensure every commit is clean.

```bash
# Verify current branch against main
./manual-test-coverage/verify-commits.sh

# Verify against a specific ref
./manual-test-coverage/verify-commits.sh HEAD~5..HEAD

# Verify a named branch
./manual-test-coverage/verify-commits.sh feature-branch
```

Output files (in `manual-test-coverage/`):

| File                | Description                 |
| ------------------- | --------------------------- |
| `verify-report.txt` | One-line per commit summary |
| `verify-detail.txt` | Full output for each commit |

### Coverage Thresholds

Both backend and fronten are configured for **100%** coverage (branches,
functions, lines, statements) in their respective `vitest.config.ts` files.
If coverage drops below 100%, the test run fails.

## CI Integration

These scripts are designed to run locally and in CI. Example GitHub Actions
workflow:

```yaml
- run: pnpm install
- run: pnpm -r run test
```

The `pnpm -r run test` command runs all workspace tests with coverage
enforcement.
