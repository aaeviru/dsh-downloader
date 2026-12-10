#!/usr/bin/env bash
# Produce the installable tarball from the committed bundle directory without
# deleting any pre-existing tarballs in the destination directory.
#   ./scripts/pack.sh         -> ./dist/deepseek-ai-dsh-experimental-downloader-<version>.tgz
#   ./scripts/pack.sh /path   -> /path/deepseek-ai-dsh-experimental-downloader-<version>.tgz
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
BUNDLE_DIR="$REPO_ROOT/bundle"
OUT_ARG="${1:-$REPO_ROOT/dist}"

for required in lib/index.js lib/client.js lib/typert.host.js lib/typert.remote-client.js; do
  if [[ ! -f "$BUNDLE_DIR/$required" ]]; then
    echo "pack: missing bundle/$required. Run ./scripts/build-bundle.sh first." >&2
    exit 1
  fi
done

ROOT_VERSION="$(node -p "require('$REPO_ROOT/package.json').version")"
BUNDLE_VERSION="$(node -p "require('$BUNDLE_DIR/package.json').version")"
if [[ "$ROOT_VERSION" != "$BUNDLE_VERSION" ]]; then
  echo "pack: version mismatch between package.json ($ROOT_VERSION) and bundle/package.json ($BUNDLE_VERSION)" >&2
  exit 1
fi

mkdir -p "$OUT_ARG"
OUT_ABS="$(cd -- "$OUT_ARG" && pwd)"

STAGE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/dsh-downloader-pack.XXXXXX")"
trap 'rm -rf "$STAGE_DIR"' EXIT

export NPM_CONFIG_CACHE="${NPM_CONFIG_CACHE:-${TMPDIR:-/tmp}/dsh-downloader-npm-cache}"
RAW_TGZ_NAME="$(cd "$BUNDLE_DIR" && npm pack --quiet --pack-destination "$STAGE_DIR" | tail -n 1)"
if [[ -z "$RAW_TGZ_NAME" || ! -f "$STAGE_DIR/$RAW_TGZ_NAME" ]]; then
  echo "pack: npm pack did not produce a tarball in $STAGE_DIR" >&2
  exit 1
fi

TARGET_TGZ="$OUT_ABS/deepseek-ai-dsh-experimental-downloader-${BUNDLE_VERSION}.tgz"
mv -f "$STAGE_DIR/$RAW_TGZ_NAME" "$TARGET_TGZ"
echo "$TARGET_TGZ"
