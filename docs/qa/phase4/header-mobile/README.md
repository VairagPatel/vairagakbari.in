# Phone and tablet header, menu and search · #69

Below 1200 px every page with a header shows the floating pill from the [approved mockup](../mockups/phones.jpg): identity, search, theme and Menu. Wider screens keep the existing header for #68.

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
- 32 Node tests and 22 browser suites pass, including the new one. `metadata.browser.cjs` needs a Netlify preview and was not run.
- Seven older suites now use the compact header or menu below 1200 px.
- Screenshots at 1200 and 1440 px match #87 on seven routes. The animated landing page differs between two captures of #87 itself.
- Added transfer: about 4.2 KB gzipped (`header.css` 1.7, `header.js` 2.4).

## Speed against #87

Local server, Lighthouse 13.9.1, mobile, medians of three. Performance and accessibility are 100 on both.

| Page | LCP #87 → branch (ms) | CLS #87 → branch |
|---|---:|---:|
| `/` | 1232 → 1232 | 0 → 0 |
| `/work/` | 1413 → 1414 | 0 → 0 |
| `/lab/rydex/` | 1053 → 1540 | 0.058 → 0 |
| `/home/` | 903 → 1054 | 0.003 → 0 |
| `/system-design.html` | 1253 → 1256 | 0 → 0 |

## Also fixed

- `/system-design.html`: the theme toggle no longer wraps onto its own line on phones.
- `/work/`: "Reset" was wired to the first button on the page, which since #66 is the theme toggle. It now resets, and the toggle no longer clears filters.

## Limitations

- Not tried on a phone, Safari or Firefox. The on-screen keyboard is only simulated.
- Back closes the menu only where `CloseWatcher` exists (Android Chrome). Elsewhere it leaves the page.
- Windows narrower than 1200 px on a computer also get this header.
- On writing pages the Menu button takes that page's green accent.
