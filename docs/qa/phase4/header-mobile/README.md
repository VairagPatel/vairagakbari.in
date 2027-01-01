# Phone and tablet header, menu and search · #69

Below 1200 px every page with a header shows the floating pill from the [approved mockup](../mockups/phones.jpg): identity, search, theme and Menu. Wider screens use the desktop header from #68.

## How it works

- `portfolio/header.js` builds the header only below 1200 px. Menu links exist only while the menu is open.
- The menu lists search, the site destinations, "On this page" (the eight sections on the 3D home, otherwise the page's own header links) and both tours. Theme stays in the pill, as in the mockup.
- Opening the menu makes the rest of the page inert and stops it scrolling. Opening search closes the menu first.
- The search panel follows the visual viewport, so an on-screen keyboard should not cover results.
- Without scripting, or in browsers without the `scripting` media query, the old header stays.
- `scripts/header.cjs` inlines `header.css` and loads the script at publish time.

## Captures

| Size | Sheet |
|---|---|
| 320 × 568 | [view](320.jpg) |
| 390 × 844 | [view](390.jpg) |
| Tablet 768 × 1024 | [view](tablet.jpg) |
| Landscape 844 × 390 | [view](landscape.jpg) |

Each sheet has light on top and dark below. The 3D home is always dark. Keyboard shots are simulated.

## Checks

- `header.browser.cjs`: 20 routes at five sizes for overflow and 44 px targets; Escape, outside tap, drag on the backdrop, rotation, resize past 1200 px, search to a lab deep link, Back, home section focus, the section counter, a shortened visual viewport, axe with the menu open in both themes, and no scripting.
- 32 Node tests and 24 browser suites pass on top of `main` with #66, #67 and #68. `metadata.browser.cjs` needs a Netlify preview and is not counted here.
- Older suites now use the compact header or menu below 1200 px.
- Screenshots at 1200 and 1440 px match `main` on seven routes. The animated landing page differs between captures.
- Added transfer: about 4.2 KB gzipped (`header.css` 1.7, `header.js` 2.5).

## Speed against `main` (ac500ab)

Local server, Lighthouse 13.9.1, mobile, medians of three. Accessibility is 100 on both and performance 99 or 100.

| Page | LCP `main` → branch (ms) | CLS `main` → branch |
|---|---:|---:|
| `/` | 1203 → 1206 | 0 → 0 |
| `/work/` | 1202 → 1202 | 0 → 0 |
| `/lab/rydex/` | 1203 → 1203 | 0 → 0.054 |
| `/home/` | 1063 → 1064 | 0.008 → 0 |
| `/system-design.html` | 1203 → 1203 | 0 → 0 |

- The `/lab/rydex/` shift is the result list filling in. It is intermittent on both builds: repeated runs measured 0 to 0.058 on `main` and 0 to 0.054 here.
- Blocking time on `/home/` varied widely on a busy machine. Nine alternating runs gave a median of 18 ms on `main` and 24 ms here, with no run over 60 ms.

## Also fixed

- `/system-design.html`: the theme toggle no longer wraps onto its own line on phones.

## Limitations

- Not tried on a phone, Safari or Firefox. The on-screen keyboard is only simulated.
- Back closes the menu only where `CloseWatcher` exists (Android Chrome). Elsewhere it leaves the page.
- Windows narrower than 1200 px on a computer also get this header.
- On writing pages the Menu button takes that page's green accent.
