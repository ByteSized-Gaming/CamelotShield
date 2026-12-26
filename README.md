# Camelot Shield

Camelot Shield is a lightweight Chrome Manifest V3 ad and tracker blocker. On this branch, YouTube is handled by code and filters from uBlock Origin. It blocks a curated set of common advertising and tracking domains, hides common ad containers, and lets you pause protection on individual sites.

## Install in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** in the upper-right corner.
3. Select **Load unpacked**.
4. Choose this `CamelotShield` folder.
5. Pin Camelot Shield from Chrome's Extensions menu.

Chrome automatically reloads a page after you pause or resume protection from the popup.

## Included features

- Network blocking through Chrome's Declarative Net Request API
- Conservative cosmetic filtering for leftover ad containers
- YouTube protection built from uBlock Origin's own scriptlets and filter lists
- One-click per-site pause/resume control
- Persistent allowlist management
- Per-page, daily, and lifetime blocking counts
- Local-only settings and statistics; no telemetry or remote server

## Important limits

This is a compact blocker, not a full replacement for uBlock Origin's filter-list engine. Manifest V3 also limits how extensions can intercept requests. YouTube frequently changes its player and ad delivery, so its enhanced protection is layered and may require future maintenance. Aggressive rules can break sites, so the included rules intentionally prioritize compatibility.

## Updating YouTube protection

YouTube changes often. To pull in uBlock Origin's latest fixes, run this with Git and Node.js 22 or later (use Git Bash on Windows), then reload the extension:

```
bash tools/update-youtube.sh
```

`youtube/build.json` records the exact uBlock Origin commits used.

## Project structure

- `manifest.json` — Chrome extension definition
- `rules/core-rules.json` — static network-blocking rules
- `service-worker.js` — settings, allowlist rules, and local statistics
- `content/cosmetic-filter.js` — hides common visible ad containers
- `content/youtube.css` — hides leftover YouTube ad boxes
- `youtube/` — generated YouTube scripts and rules from uBlock Origin. Do not edit by hand
- `tools/update-youtube.sh` — rebuilds `youtube/` from the newest uBlock Origin code and filters
- `popup/` — toolbar popup
- `options/` — allowlist and statistics settings
- `icons/` — generated toolbar and extension icons

## Privacy

Camelot Shield makes no network calls of its own. Browsing data, settings, and counters are not transmitted anywhere.

## License

This branch is licensed under the GNU GPL v3.0 or later (see `LICENSE`), because `youtube/` contains code from [uBlock Origin](https://github.com/gorhill/uBlock) by Raymond Hill and contributors, and filters from [uAssets](https://github.com/uBlockOrigin/uAssets) and [EasyList](https://easylist.to/). `tools/update-youtube.sh` downloads the matching source.

Camelot Shield's own original code is also available under the MIT License (see `LICENSE-MIT.txt`). This project is not affiliated with or endorsed by uBlock Origin.
