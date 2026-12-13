#!/usr/bin/env bash
# Unified verification entrypoint for dsh-downloader (workflow.md §4.1).
# Usage:
#   ./scripts/verify.sh            # Run all 8 stages (including DSH Web Playwright smoke)
#   ./scripts/verify.sh --skip-web # Run stages 1-7 and skip DSH Web Playwright smoke
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

SKIP_WEB=0
for arg in "$@"; do
  case "$arg" in
    --skip-web) SKIP_WEB=1 ;;
    -h|--help)
      sed -n '2,5p' "$0"
      exit 0
      ;;
    *)
      echo "verify: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [[ -n "${DSH_HARNESS_DIR:-}" ]]; then
  HARNESS_DIR="${DSH_HARNESS_DIR}"
elif [[ -n "${DSH_CHECKOUT:-}" ]]; then
  HARNESS_DIR="${DSH_CHECKOUT}"
elif [[ -d "$REPO_ROOT/../deepseek-harness" ]]; then
  HARNESS_DIR="$(cd -- "$REPO_ROOT/../deepseek-harness" && pwd)"
elif [[ -d "$REPO_ROOT/../../deepseek-harness" ]]; then
  HARNESS_DIR="$(cd -- "$REPO_ROOT/../../deepseek-harness" && pwd)"
else
  HARNESS_DIR="$HOME/projects/project/deepseek-harness"
fi

if [[ ! -f "$HARNESS_DIR/.oxlintrc.json" ]]; then
  echo "verify: deepseek-harness not found at $HARNESS_DIR (set DSH_HARNESS_DIR or DSH_CHECKOUT)" >&2
  exit 1
fi

export DSH_HARNESS_DIR="$HARNESS_DIR"
export DSH_VERIFY_PORT="${DSH_VERIFY_PORT:-3299}"

echo "==> [1/8] Checking git whitespace / conflict markers (git diff --check)..."
git diff --check

echo "==> [2/8] Building plugin bundle and auditing runtime artifacts..."
./scripts/build-bundle.sh
for required in \
  bundle/package.json \
  bundle/cordis.patch.yml \
  bundle/lib/index.js \
  bundle/lib/client.js \
  bundle/lib/typert.host.js \
  bundle/lib/typert.remote-client.js \
  bundle/locale/en.json; do
  if [[ ! -f "$REPO_ROOT/$required" ]]; then
    echo "verify: missing required runtime artifact $required" >&2
    exit 1
  fi
done
if ! git -C "$REPO_ROOT" ls-files --error-unmatch bundle/package.json >/dev/null 2>&1; then
  echo "verify: bundle/package.json must stay tracked by git" >&2
  exit 1
fi

echo "==> [3/8] Typechecking source and test files (tsconfig.test.json --noEmit)..."
./node_modules/.bin/tsc -p tsconfig.test.json --noEmit

echo "==> [4/8] Running unit and client test suite with 100% coverage..."
./node_modules/.bin/vitest run --coverage

echo "==> [5/8] Linting src/ with oxlint (read-only harness config)..."
PATH="$REPO_ROOT/node_modules/.bin:$PATH" ./node_modules/.bin/oxlint \
  -c "$HARNESS_DIR/.oxlintrc.json" \
  --tsconfig ./tsconfig.host.json \
  src

echo "==> [6/8] Packing distributable tarball into ./dist..."
PACKED_TGZ="$(./scripts/pack.sh ./dist | tail -n 1)"
echo "    Created package: $PACKED_TGZ"

echo "==> [7/8] Verifying isolated profile cold-install & ESM imports..."
./scripts/verify-install.sh

if [[ "$SKIP_WEB" -eq 1 ]]; then
  echo "==> [8/8] Skipping DSH Web Playwright smoke (--skip-web)."
else
  echo "==> [8/8] Verifying DSH Web cold-install & Playwright smoke (port $DSH_VERIFY_PORT)..."
  ./scripts/verify-web.sh "$PACKED_TGZ"
fi

echo "==> All automated verification checks passed."
