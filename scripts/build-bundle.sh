#!/usr/bin/env bash
# Build the standalone distributable bundle inside this repository using a read-only
# deepseek-harness checkout, then sync artifacts into bundle/ and audit host imports.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
if [[ -n "${DSH_HARNESS_DIR:-}" ]]; then
  HARNESS_DIR="${DSH_HARNESS_DIR}"
elif [[ -n "${DSH_CHECKOUT:-}" ]]; then
  HARNESS_DIR="${DSH_CHECKOUT}"
elif [[ -d "/home/aaevi/projects/project/deepseek-harness" ]]; then
  HARNESS_DIR="/home/aaevi/projects/project/deepseek-harness"
else
  HARNESS_DIR="/home/aaevi/projects/deepseek-harness"
fi

if [[ ! -d "$HARNESS_DIR/packages/typert/protocol" ]]; then
  echo "build-bundle: deepseek-harness not found at $HARNESS_DIR (set DSH_HARNESS_DIR or DSH_CHECKOUT)" >&2
  exit 1
fi

if [[ ! -d "$HARNESS_DIR/vendor/cordis/lib" ]]; then
  echo "build-bundle: deepseek-harness at $HARNESS_DIR has no built artifacts (run 'pnpm install && pnpm run build:artifacts' in $HARNESS_DIR first)" >&2
  exit 1
fi

link_pnpm_pkg() {
  local pkg="$1"
  local dest="$2"
  local direct="$HARNESS_DIR/node_modules/$pkg"
  local resolved=""
  if [[ -e "$direct" ]]; then
    resolved="$(realpath "$direct" 2>/dev/null || true)"
  fi
  if [[ -z "$resolved" || ! -d "$resolved" ]]; then
    local hoisted="$HARNESS_DIR/node_modules/.pnpm/node_modules/$pkg"
    if [[ -e "$hoisted" ]]; then
      resolved="$(realpath "$hoisted" 2>/dev/null || true)"
    fi
  fi
  if [[ -z "$resolved" || ! -d "$resolved" ]]; then
    resolved="$(find "$HARNESS_DIR/node_modules/.pnpm" -maxdepth 5 -path "*/node_modules/$pkg" -type d | head -n 1)"
  fi
  if [[ -n "$resolved" && -d "$resolved" ]]; then
    mkdir -p "$(dirname "$dest")"
    ln -sfn "$resolved" "$dest"
    return 0
  fi
  return 1
}

ensure_standalone_pkg() {
  local pkg="$1"
  local version="$2"
  local dest="$3"
  if link_pnpm_pkg "$pkg" "$dest"; then
    return 0
  fi
  local standalone_dir="$REPO_ROOT/node_modules/.standalone-deps"
  local installed="$standalone_dir/node_modules/$pkg"
  if [[ ! -f "$installed/package.json" ]]; then
    mkdir -p "$standalone_dir"
    local npm_cache="${NPM_CONFIG_CACHE:-${TMPDIR:-/tmp}/dsh-downloader-npm-cache}"
    echo "build-bundle: installing standalone dependency $pkg@$version into node_modules/.standalone-deps"
    if ! NPM_CONFIG_CACHE="$npm_cache" \
      npm install --offline --no-audit --no-fund --no-save --prefix "$standalone_dir" "${pkg}@${version}" >/dev/null 2>&1; then
      NPM_CONFIG_CACHE="$npm_cache" \
        npm install --no-audit --no-fund --no-save --prefix "$standalone_dir" "${pkg}@${version}" >/dev/null
    fi
  fi
  ln -sfn "$installed" "$dest"
}

setup_local_node_modules() {
  local nm="$REPO_ROOT/node_modules"
  mkdir -p "$nm/@deepseek-ai" "$nm/@types" "$nm/@testing-library" "$nm/@vitest" "$nm/.bin"

  ln -sfn "$HARNESS_DIR/vendor/cordis" "$nm/@deepseek-ai/cordis"
  ln -sfn "$HARNESS_DIR/vendor/schemastery" "$nm/@deepseek-ai/schemastery"
  ln -sfn "$HARNESS_DIR/packages/core/tools" "$nm/@deepseek-ai/dsh-tools"
  ln -sfn "$HARNESS_DIR/packages/credentials/credentials" "$nm/@deepseek-ai/dsh-credentials"
  ln -sfn "$HARNESS_DIR/packages/typert/protocol" "$nm/@deepseek-ai/dsh-typert-protocol"
  ln -sfn "$HARNESS_DIR/packages/api/remotes" "$nm/@deepseek-ai/dsh-api-remotes"
  ln -sfn "$HARNESS_DIR/packages/client/locale" "$nm/@deepseek-ai/dsh-client-locale"
  ln -sfn "$HARNESS_DIR/packages/client/ui-layout" "$nm/@deepseek-ai/dsh-client-ui-layout"
  ln -sfn "$HARNESS_DIR/packages/client/ui-plugin-manager" "$nm/@deepseek-ai/dsh-client-ui-plugin-manager"
  ln -sfn "$HARNESS_DIR/packages/client/ui-primitives" "$nm/@deepseek-ai/dsh-client-ui-primitives"
  ln -sfn "$HARNESS_DIR/packages/client/ui-renderer" "$nm/@deepseek-ai/dsh-client-ui-renderer"
  ln -sfn "$HARNESS_DIR/packages/client/ui-sidebar" "$nm/@deepseek-ai/dsh-client-ui-sidebar"
  ln -sfn "$HARNESS_DIR/packages/client/ui-slots" "$nm/@deepseek-ai/dsh-client-ui-slots"
  ln -sfn "$REPO_ROOT" "$nm/@deepseek-ai/dsh-experimental-downloader"

  for pkg in zod fast-xml-parser react react-dom clsx tsdown @types/node @types/react @types/react-dom vitest jsdom @testing-library/react @testing-library/dom @vitest/coverage-v8; do
    link_pnpm_pkg "$pkg" "$nm/$pkg" || echo "build-bundle: warning: could not locate $pkg in $HARNESS_DIR/node_modules" >&2
  done

  ensure_standalone_pkg "fast-xml-validator" "1.4.2" "$nm/fast-xml-validator"

  for bin in vitest tsc tsdown oxlint tsgolint; do
    if [[ -x "$HARNESS_DIR/node_modules/.bin/$bin" ]]; then
      ln -sfn "$HARNESS_DIR/node_modules/.bin/$bin" "$nm/.bin/$bin"
    fi
  done
}

echo "build-bundle: linking read-only harness dependencies into local node_modules"
setup_local_node_modules

cd "$REPO_ROOT"
rm -rf "$REPO_ROOT/lib" "$REPO_ROOT/tsconfig.host.tsbuildinfo" "$REPO_ROOT/tsconfig.client.tsbuildinfo"

echo "build-bundle: generating Typert metadata (lib/typert.*)"
node --experimental-strip-types "$REPO_ROOT/scripts/generate-typert.ts"

echo "build-bundle: typechecking and emitting declarations (tsc -b .)"
"$HARNESS_DIR/node_modules/.bin/tsc" -b .

echo "build-bundle: bundling Host, Typert, and Client outputs (tsdown)"
DSH_HARNESS_DIR="$HARNESS_DIR" "$HARNESS_DIR/node_modules/.bin/tsdown"

echo "build-bundle: syncing lib/, locale/, and cordis.patch.yml into bundle/"
rm -rf "$REPO_ROOT/bundle/lib" "$REPO_ROOT/bundle/locale"
mkdir -p "$REPO_ROOT/bundle/lib" "$REPO_ROOT/bundle/locale"
cp -R "$REPO_ROOT/lib/." "$REPO_ROOT/bundle/lib/"
rm -f \
  "$REPO_ROOT/bundle/lib/"*.src.js \
  "$REPO_ROOT/bundle/lib/tsconfig.host.tsbuildinfo" \
  "$REPO_ROOT/bundle/lib/tsconfig.client.tsbuildinfo"
cp -R "$REPO_ROOT/locale/." "$REPO_ROOT/bundle/locale/"
cp "$REPO_ROOT/cordis.patch.yml" "$REPO_ROOT/bundle/cordis.patch.yml"

echo "build-bundle: auditing external imports in bundle/lib/*.js (Host, Typert, and Client)"
HARNESS_DIR="$HARNESS_DIR" node --input-type=module -e '
  import fs from "node:fs";
  import path from "node:path";
  import { createRequire } from "node:module";
  const require = createRequire(import.meta.url);
  const ts = require(`${process.env.HARNESS_DIR}/node_modules/typescript`);
  const libDir = "bundle/lib";
  const jsFiles = fs.readdirSync(libDir)
    .filter(name => name.endsWith(".js"))
    .sort()
    .map(name => path.join(libDir, name));
  const clientAllowed = new Set([
    "react",
    "react/jsx-runtime",
    "react-dom",
    "react-dom/client",
    "zod",
    "@deepseek-ai/dsh-client-ui-primitives",
    "@deepseek-ai/dsh-client-ui-primitives/client",
  ]);
  for (const file of jsFiles) {
    const isClient = file === path.join(libDir, "client.js");
    const allowed = isClient
      ? clientAllowed
      : file === path.join(libDir, "index.js")
        ? new Set(["@deepseek-ai/cordis"])
        : new Set();
    const code = fs.readFileSync(file, "utf8");
    const { importedFiles } = ts.preProcessFile(code, true, true);
    const disallowed = importedFiles
      .map(entry => entry.fileName)
      .filter(spec => isClient
        ? !allowed.has(spec)
        : !spec.startsWith("node:") && !spec.startsWith("./") && !allowed.has(spec));
    if (disallowed.length > 0) {
      console.error(`Disallowed external imports in ${file}:`, [...new Set(disallowed)]);
      process.exit(1);
    }
  }
  console.log(`Bundle import audit passed (${jsFiles.length} files checked, including client.js).`);
'
