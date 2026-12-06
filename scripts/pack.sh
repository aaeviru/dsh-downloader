#!/usr/bin/env bash
# Produce the installable tarball from the committed bundle directory.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/dist}"
mkdir -p "$OUT"
OUT_ABS="$(cd -- "$OUT" && pwd)"
rm -f "$OUT_ABS"/*.tgz
export NPM_CONFIG_CACHE="${NPM_CONFIG_CACHE:-${TMPDIR:-/tmp}/dsh-downloader-npm-cache}"
(cd "$ROOT/bundle" && npm pack --quiet --pack-destination "$OUT_ABS" >/dev/null)
ls -1 "$OUT_ABS"/*.tgz
