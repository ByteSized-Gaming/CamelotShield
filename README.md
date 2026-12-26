# Camelot Shield

Camelot Shield is an original, lightweight Chrome Manifest V3 ad and tracker blocker. It blocks a curated set of common advertising and tracking domains, hides common ad containers, and lets you pause protection on individual sites.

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
- Layered YouTube protection, with a separate switch for each layer in Settings
- One-click per-site pause/resume control
- Persistent allowlist management
- Per-page, daily, and lifetime blocking counts
- Local-only settings and statistics; no telemetry or remote server

## YouTube layers

| Layer | Default | What it does |
|---|---|---|
| Player data | On | Renames ad fields in player responses, so no ads are scheduled |
| Network | On | Blocks ad and tracking requests |
| Cosmetic | On | Hides ad boxes with a stylesheet |
| Skipper | Off | Mutes and fast-forwards ads that still play. Easy to detect |
| Server-inserted ads | Off | Skips ads joined into the stream. Experimental, easy to detect |

The approach is informed by how uBlock Origin Lite handles YouTube. The code is original: no uBlock Origin code or filter lists are included.

## Important limits

This is a compact blocker, not a full replacement for uBlock Origin's filter-list engine. Manifest V3 also limits how extensions can intercept requests. YouTube frequently changes its player and ad delivery, so its enhanced protection is layered and may require future maintenance. Aggressive rules can break sites, so the included rules intentionally prioritize compatibility.

## Project structure

- `manifest.json` — Chrome extension definition
- `rules/core-rules.json` — static network-blocking rules
- `service-worker.js` — settings, allowlist rules, and local statistics
- `content/cosmetic-filter.js` — hides common visible ad containers
- `content/youtube-main.js` — renames ad fields in YouTube player data
- `content/youtube.css` — hides YouTube ad boxes
- `content/youtube-skipper.js` — optional: skips, mutes, and accelerates ads that still play
- `content/youtube-ssap.js` — optional: skips prerolls joined into the video stream
- `popup/` — toolbar popup
- `options/` — allowlist and statistics settings
- `icons/` — generated toolbar and extension icons

## Privacy

Camelot Shield makes no network calls of its own. Browsing data, settings, and counters are not transmitted anywhere.

## License

MIT
