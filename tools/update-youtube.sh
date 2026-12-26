#!/usr/bin/env bash
# Rebuilds youtube/ from the newest uBlock Origin code and filter lists.
# Needs git and Node.js 22 or later. On Windows, run it from Git Bash.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

git clone -q --depth 1 "${UBLOCK_REPO:-https://github.com/gorhill/uBlock}" "$WORK/uBlock"
git clone -q --depth 1 "${UASSETS_REPO:-https://github.com/uBlockOrigin/uAssets}" "$WORK/uAssets"

cd "$WORK/uBlock"
B="$WORK/build"
bash tools/make-nodejs.sh "$B"
cp platform/mv3/*.json platform/mv3/*.js "$B/"
cp platform/mv3/extension/js/ubo-parser.js platform/mv3/extension/js/utils.js "$B/js/"
cp src/lib/punycode.js src/js/publicsuffix.js src/js/trusted-tokens.js "$B/js/"
cp -R src/lib/regexanalyzer src/js/resources platform/mv3/extension/js/offscreen "$B/js/"
cp src/js/{regex-analyzer,make-scriptlets,make-utils,safe-replace}.js src/js/scriptlet*.template.js "$B/js/offscreen/"
cp -R platform/mv3/scriptlets platform/mv3/chromium "$B/"
cp -R src/web_accessible_resources "$B/"

OUT="$WORK/out"
mkdir -p "$OUT"
echo '{}' > "$OUT/manifest.json"
cd "$B"
node -e '
const fs = require("fs");
const wanted = ["ublock-filters", "easylist", "easyprivacy"];
const all = JSON.parse(fs.readFileSync("rulesets.json"));
fs.writeFileSync("rulesets.json", JSON.stringify(all.filter((r) => wanted.includes(r.id))));
'
UASSETS_DIR="$WORK/uAssets" node --no-warnings \
  --import "file://$(cd "$ROOT/tools" && (pwd -W 2>/dev/null || pwd) | sed 's#^\([A-Za-z]:\)#/\1#; s# #%20#g')/youtube-only-fetch.mjs" \
  make-rulesets.js output="$OUT" platform=chromium

node "$ROOT/tools/collect-youtube.mjs" "$OUT" "$WORK/uBlock" "$ROOT/youtube" \
  "$(git -C "$WORK/uBlock" log -1 --format='%H %cI')" \
  "$(git -C "$WORK/uAssets" log -1 --format='%H %cI')"
