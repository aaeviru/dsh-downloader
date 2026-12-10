#!/usr/bin/env bash
# Lightweight 3-layer DSH Web cold-install & Playwright smoke verification:
#   1. Cold-install packed .tgz into an isolated DSH_HOME web profile (reject link:)
#   2. Boot `dsh web` on DSH_VERIFY_PORT (default 3299) and verify boot.html + client bundle HTTP 200
#   3. Drive headless Chromium via Playwright to verify the Downloader sidebar icon,
#      DownloaderPanel mount, and Plugins -> Downloader SettingsPage render with zero page errors.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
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

if [[ ! -f "$HARNESS_DIR/apps/cli/src/bin.ts" ]]; then
  echo "verify-web: deepseek-harness not found at $HARNESS_DIR (set DSH_HARNESS_DIR or DSH_CHECKOUT)" >&2
  exit 1
fi

VERSION="$(node -p "require('$REPO_ROOT/bundle/package.json').version")"
TGZ="${1:-$REPO_ROOT/dist/deepseek-ai-dsh-experimental-downloader-${VERSION}.tgz}"
PORT="${DSH_VERIFY_PORT:-3299}"

if [[ ! -f "$TGZ" ]]; then
  echo "verify-web: tarball not found at $TGZ (run ./scripts/pack.sh first)" >&2
  exit 1
fi
TGZ="$(realpath "$TGZ")"

WORK="$(mktemp -d "${TMPDIR:-/tmp}/dsh-downloader-web-verify.XXXXXX")"
WEB_PID=""
cleanup() {
  if [[ -n "$WEB_PID" ]]; then
    kill "$WEB_PID" 2>/dev/null || true
    wait "$WEB_PID" 2>/dev/null || true
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT

ORIG_XDG_CACHE_HOME="${XDG_CACHE_HOME:-$HOME/.cache}"
mkdir -p "$WORK/home" "$WORK/data" "$WORK/cache" "$WORK/npm-cache"
export DSH_HOME="$WORK/home"
export XDG_DATA_HOME="$WORK/data"
export XDG_CACHE_HOME="$WORK/cache"
export NPM_CONFIG_CACHE="$WORK/npm-cache"
if [[ -z "${PLAYWRIGHT_BROWSERS_PATH:-}" ]]; then
  HARNESS_PW_CACHE="$HARNESS_DIR/node_modules/.cache/ms-playwright"
  if [[ -d "$HARNESS_PW_CACHE" ]] && compgen -G "$HARNESS_PW_CACHE/chromium*" >/dev/null; then
    export PLAYWRIGHT_BROWSERS_PATH="$HARNESS_PW_CACHE"
  else
    export PLAYWRIGHT_BROWSERS_PATH="$ORIG_XDG_CACHE_HOME/ms-playwright"
  fi
fi
export PATH="$HARNESS_DIR/node_modules/.bin:$PATH"

cd "$HARNESS_DIR"
echo "==> [Web 1/3] Cold-installing $(basename "$TGZ") into isolated DSH web profile..."
node --import tsx/esm apps/cli/src/bin.ts plugin --profile web add "$TGZ" >/dev/null

if grep -q '"link:' "$DSH_HOME/profiles/web/package.json"; then
  echo "verify-web: profile recorded a link: dependency instead of a packed tarball" >&2
  exit 1
fi

echo "==> [Web 2/3] Starting dsh web on port $PORT and verifying boot.html + client bundle route..."
node --import tsx/esm apps/cli/src/bin.ts web --port "$PORT" --no-open > "$WORK/web.log" 2>&1 &
WEB_PID=$!

for _ in $(seq 1 40); do
  if grep -q "http://127.0.0.1:$PORT" "$WORK/web.log" 2>/dev/null; then
    break
  fi
  if ! kill -0 "$WEB_PID" 2>/dev/null; then
    cat "$WORK/web.log" >&2
    exit 1
  fi
  sleep 0.5
done

if grep -q "entry did not activate" "$WORK/web.log"; then
  echo "verify-web: plugin failed to activate in Host:" >&2
  cat "$WORK/web.log" >&2
  exit 1
fi

export TOKEN_URL="$(grep -oE "http://127\.0\.0\.1:$PORT/\?token=[^[:space:]]+" "$WORK/web.log" | head -n 1)"
if [[ -z "$TOKEN_URL" ]]; then
  echo "verify-web: failed to obtain TOKEN_URL from dsh web log:" >&2
  cat "$WORK/web.log" >&2
  exit 1
fi

curl -sL -c "$WORK/cj" -b "$WORK/cj" -o "$WORK/boot.html" "$TOKEN_URL"
REV="$({ grep -oE 'dsh-experimental-downloader/client\.js&rev=[0-9a-f]+' "$WORK/boot.html" || true; } | head -n 1 | cut -d= -f2)"
if [[ -z "$REV" ]]; then
  echo "verify-web: @deepseek-ai/dsh-experimental-downloader missing from boot.html" >&2
  exit 1
fi

HTTP_CODE="$(curl -s -b "$WORK/cj" -o "$WORK/mod.js" -w "%{http_code}" \
  "http://127.0.0.1:$PORT/plugins/??@deepseek-ai/dsh-experimental-downloader/client.js&rev=$REV")"
if [[ "$HTTP_CODE" != "200" ]]; then
  echo "verify-web: module route returned HTTP $HTTP_CODE" >&2
  exit 1
fi

echo "==> [Web 3/3] Running Playwright Chromium smoke check (panel + Plugins settings page)..."
export VERIFY_HARNESS_DIR="$HARNESS_DIR"
node --input-type=module -e '
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { chromium } = await import(
  pathToFileURL(`${process.env.VERIFY_HARNESS_DIR}/apps/web/node_modules/playwright/index.mjs`).href
);
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));

  await page.goto(process.env.TOKEN_URL, { waitUntil: "load", timeout: 40000 });
  await page.waitForTimeout(3000);

  for (let i = 0; i < 4; i++) {
    const btn = page.getByRole("button", { name: /Continue|Got it|Close|Skip|Later|继续|我知道了|关闭/i }).first();
    if (await btn.isVisible().catch(() => false)) {
      await btn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(400);
    }
  }

  const downloaderBtn = page.locator("button[aria-label=\"Downloader\"], button[aria-label=\"下载器\"]").first();
  await downloaderBtn.waitFor({ state: "visible" });
  await downloaderBtn.click({ force: true });

  const h1 = page.locator("h1").filter({ hasText: /Downloader|下载器/ }).first();
  await h1.waitFor({ state: "visible" });
  await page.locator("input[aria-label=\"Search\"], input[aria-label=\"搜索\"]").first().waitFor({ state: "visible" });

  const pluginsBtn = page.locator("button[aria-label=\"Plugins\"], button[aria-label=\"插件\"]").first();
  await pluginsBtn.waitFor({ state: "visible" });
  await pluginsBtn.click({ force: true });

  const pkgOpenBtn = page.locator("[data-plugin-package=\"@deepseek-ai/dsh-experimental-downloader\"] button:not([role=\"switch\"])").first();
  await pkgOpenBtn.waitFor({ state: "visible" });
  await pkgOpenBtn.click({ force: true });

  const detail = page.locator("[data-plugin-detail=\"@deepseek-ai/dsh-experimental-downloader\"]");
  await detail.waitFor({ state: "visible" });
  const cfgBtn = detail.locator("button[aria-label^=\"Configure \"], button[aria-label^=\"配置 \"]").first();
  await cfgBtn.waitFor({ state: "visible" });
  await cfgBtn.click({ force: true });

  const cfgSection = page.locator("[data-plugin-config]");
  await cfgSection.waitFor({ state: "visible" });
  await cfgSection.locator("h2").filter({ hasText: /Settings|设置/ }).first().waitFor({ state: "visible" });
  await cfgSection.locator("input[type=\"text\"]").first().waitFor({ state: "visible" });

  assert.equal(errors.length, 0, `Uncaught page errors: ${errors.join("; ")}`);
  console.log("Web smoke passed: Downloader panel and SettingsPage rendered with 0 page errors.");
} finally {
  await browser.close();
}
'
