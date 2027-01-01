# Wide floating header · #68

Every page with a header has the new one from 1200 px wide. Narrower screens keep the old header (#69).

## How it works

- `scripts/desktop-header.cjs` adds the portrait and name, five site links, search and Ask to each header at publish time.
- `portfolio/desktop-header.css` applies from 1200 px, the breakpoint shared with #69.
- `portfolio/desktop-header.js` adds `compact` above 48 px of scroll and removes it at 16 px or less.
- The header box stays 96 px high and fixed. The pill is a pseudo-element and its ends move with transforms.
- Pages whose header was in the flow get 96 px of body padding instead.

## 3D home

The owner chose a **Sections** dropdown: the pill has the same five links as other pages, and all eight sections and both tours sit under one button. `portfolio/start.js` treats the menu as a dropdown at every width, places it before Ask on wide screens so tab order matches, and moves the current-link mark with the scene (Work, Experience, otherwise Home).

## Choices to review

- The issue asks for portrait and name, so they replace the mockup's `VA.`.
- Search keeps one width in both states. It is an icon from 1200 to 1279 px on pages without a search field. The mockup shrinks it in the pill.
- "Ask Vairag" keeps its full label. Sections sits to its left.
- Back links such as "← All projects" are hidden on wide screens. The Work link keeps the gallery filters. Download PDF, RSS and Skip to work stay.

## Evidence

[Top, pill, top again, direct anchor entry and keyboard focus, both themes](desktop.jpg). Still frames, not a video.

[3D home: top, direct entry at #work, Sections open, back at top and the contact scene](home.jpg).

## Checks

- 32 Node tests and 22 browser suites pass, including the new `desktop-header.browser.cjs`: 15 routes at 1200, 1280, 1440 and 1920 px in both themes (fit, thresholds with reversals, no layout shift inside the header), direct anchor entry, tab order, search focus return, the Sections menu, reduced motion, narrow widths and no script.
- Browser tests changed for the new header: commands, gallery, navigation, portfolio, scenes, tours and writing.
- `metadata.browser.cjs` needs a Netlify preview and was not run.
- The first screen of 15 routes at 320, 390, 768 and 1199 px matches the #87 build, except `/` at 1199 px, which also differs between two captures of #87 itself.
- Added compressed weight: script 0.4 KB, CSS about 2 KB (inline), portrait 3.2 KB (wide only).

## Speed against #87

Local server, Lighthouse 13.9.1. Medians of three, except `/home/#contact` mobile LCP, which is from nine alternating runs. Accessibility 100 in every run.

| Page | Profile | LCP #87 → branch (ms) | CLS #87 → branch |
|---|---|---:|---:|
| `/` | desktop | 282 → 323 | 0 → 0 |
| `/` | mobile | 1233 → 1203 | 0 → 0 |
| `/work/` | desktop | 377 → 340 | 0 → 0 |
| `/work/` | mobile | 1411 → 1202 | 0 → 0 |
| `/lab/rydex/` | desktop | 330 → 323 | 0 → 0.022 |
| `/lab/rydex/` | mobile | 1053 → 1203 | 0.058 → 0.058 |
| `/home/#contact` | desktop | 1048 → 1089 | 0.002 → 0 |
| `/home/#contact` | mobile | 905 → 1054 | 0.008 → 0.008 |

**Intermittent slow load, present before this change:** `/home/#contact` on mobile reached 5.4 to 5.6 s LCP in two of nine runs, both on the #87 build and on this branch. That is over the 2.5 s gate and needs its own fix.

## Limitations

- At 200% zoom on a 1440 px window the page is 720 px wide, so it gets the narrow header.
- Chrome only, with emulated sizes. Safari and Firefox are untested.
- The 3D home caption shifts slightly when its text changes. That is unchanged here.
- No Netlify preview yet.
