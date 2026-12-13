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
HARNESS_DIR="$HARNESS_DIR" REPO_ROOT="$REPO_ROOT" node --input-type=module -e '
  import fs from "node:fs";
  import path from "node:path";
  import { createRequire } from "node:module";
  const require = createRequire(import.meta.url);
  const ts = require(`${process.env.HARNESS_DIR}/node_modules/typescript`);
  const repoRoot = process.env.REPO_ROOT;
  const bundleDir = path.join(repoRoot, "bundle");
  const pkg = JSON.parse(fs.readFileSync(path.join(bundleDir, "package.json"), "utf8"));

  const requiredFiles = new Set(["package.json"]);
  if (typeof pkg.main === "string") requiredFiles.add(pkg.main);
  if (typeof pkg.types === "string") requiredFiles.add(pkg.types);
  if (typeof pkg.dsh?.bundle?.patch === "string") requiredFiles.add(pkg.dsh.bundle.patch);
  for (const target of Object.values(pkg.exports ?? {})) {
    const entries = typeof target === "string" ? [target] : Object.values(target ?? {});
    for (const rel of entries) {
      if (typeof rel === "string" && !rel.includes("*")) requiredFiles.add(rel);
    }
  }
  const sourceLocales = fs.readdirSync(path.join(repoRoot, "locale")).filter(f => f.endsWith(".json")).sort();
  if (sourceLocales.length === 0) throw new Error("verify: no locale/*.json files found");
  for (const file of sourceLocales) requiredFiles.add(path.join("locale", file));

  for (const rel of requiredFiles) {
    const full = path.resolve(bundleDir, rel);
    if (!fs.existsSync(full)) {
      console.error(`verify: missing required runtime artifact bundle/${rel}`);
      process.exit(1);
    }
  }

  const libDir = path.join(bundleDir, "lib");
  const jsFiles = fs.readdirSync(libDir).filter(f => f.endsWith(".js")).sort();
  let chunkCount = 0;
  for (const name of jsFiles) {
    const full = path.join(libDir, name);
    const { importedFiles } = ts.preProcessFile(fs.readFileSync(full, "utf8"), true, true);
    for (const entry of importedFiles) {
      if (!entry.fileName.startsWith("./")) continue;
      chunkCount += 1;
      const target = path.resolve(libDir, entry.fileName);
      if (!fs.existsSync(target)) {
        console.error(`verify: missing relative chunk ${entry.fileName} imported by bundle/lib/${name}`);
        process.exit(1);
      }
    }
  }
  if (chunkCount === 0) {
    console.error("verify: expected shared Typert relative chunk import in bundle/lib/*.js");
    process.exit(1);
  }
  console.log(`Bundle manifest audit passed (${requiredFiles.size} exported/locale files, ${chunkCount} relative chunk imports verified).`);
'
TRACKED_BUNDLE="$(git -C "$REPO_ROOT" ls-files bundle/)"
if [[ "$TRACKED_BUNDLE" != "bundle/package.json" ]]; then
  echo "verify: git must track only bundle/package.json under bundle/; found:" >&2
  echo "$TRACKED_BUNDLE" >&2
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
