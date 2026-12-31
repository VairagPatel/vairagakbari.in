# Themes, type and controls · #66

Light ("warm paper") and dark ("night") themes on every page except the 3D home. The system setting applies until a visitor chooses with the header toggle. The choice is stored in `localStorage` and applies before first paint.

## How it works

- `portfolio/theme.css` holds the colour, focus, code, chart, scene label, type and shape tokens. Page stylesheets use the tokens instead of literal colours.
- `scripts/theme.cjs` inlines the tokens, loads `theme.js`, preloads the heading font and adds the toggle at publish time.
- Headings use a Latin subset of Inter 800 (24.4 KB, [OFL](../../../../portfolio/fonts/INTER-LICENSE.txt)) with a size-adjusted Arial Bold fallback. `font-display: optional` avoids a late swap.
- Browsers without `light-dark()` keep the night palette.

## Evidence

| | 320 px | 390 px | 1440 px |
|---|---|---|---|
| Landing, projects, experience, writing, résumé, gallery | [view](main-320.jpg) | [view](main-390.jpg) | [view](main-1440.jpg) |
| Lab, system design, Ask | [view](lab-320.jpg) | [view](lab-390.jpg) | [view](lab-1440.jpg) |
| Case study, comparison, article, 404, tour, home | [view](more-320.jpg) | [view](more-390.jpg) | [view](more-1440.jpg) |

Light is the top row of each sheet.

## Checks

- `theme.browser.cjs` on 22 routes: no axe colour-contrast violations in either theme at 390 and 1440 px, and no horizontal overflow at 320, 390, 720 and 1440 px. 720 stands in for 200% zoom on a 1440 px window. Keyboard toggle, visible focus, persistence, blocked storage and disabled scripting pass.
- axe skips text over gradients, so the test removes background images and compares against the solid theme colour.
- 32 Node tests, the release check and 20 of 21 browser suites pass. `metadata.browser.cjs` needs Netlify redirects and returns 404 on the local server. Run it against the preview.
- Scroll probe unchanged: 17 ms median and p95.

## Speed against `main`

Local server, Lighthouse 13.9.1, three runs. Compare the two columns only. These are not comparable with the preview baseline in #65. Performance is 99 or 100 and accessibility 100 throughout.

| Page | Profile | LCP `main` → branch (ms) | CLS `main` → branch |
|---|---|---:|---:|
| `/` | mobile | 901 → 1231 | 0.002 → 0 |
| `/work/` | mobile | 1052 → 1409 | 0 → 0 |
| `/lab/rydex/` | mobile | 1052 → 1052 | 0.065 → 0.058 |
| `/lab/rydex/` | desktop | 282 → 283 | 0.023 → 0.023 |
| `/home/#contact` | mobile | 816 → 903 | 0.008 → 0.008 |

The first build swapped the font in late and pushed mobile LCP on the home to 5.4 s in two of three runs. Preloading it fixed that. Landing and projects now load about 0.35 s later on simulated mobile, still under the 2.5 s gate. Added weight is the font plus about 2 KB of compressed CSS and script.

## Limitations

- The 3D home gained both themes later, in [#73](../scenes/README.md). Drawn maps, the routing console and the experience rack stay dark in both themes (#75, #77).
- The résumé sheet stays white paper in both themes.
- Heading sizes are still set per page. The shared type scale is defined for the page redesigns (#72 to #77).
- On a slow first visit the heading may stay in Arial until the next page.
- Chrome with emulated sizes only. Safari, Firefox and physical phones are untested. Controls' 3:1 contrast was chosen by token, not machine checked.
