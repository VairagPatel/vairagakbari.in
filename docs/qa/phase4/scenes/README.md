# 3D home scenes in both themes · #73

`/home/` now follows the system setting and the header toggle, like the other pages. The renderer, camera, single canvas and eight scenes are unchanged.

## What changed

- Every material has a night and a day colour. One shared uniform switches them, so a theme change recompiles nothing and works while paused.
- By day the background tint is a pale wash of each scene's hue, accents use a deeper shade of it, and stars and gates are darkened to read on paper.
- Headings use the italic serif accent from the approved mockup.
- Past Contact, the planet scrolls away with the page and the tint and stars fade to the page colour where the footer starts. There is no ninth scene.
- Scroll stops are recalculated when fonts finish loading, as well as on resize.
- Browsers without `light-dark()` keep the night scenes.

## Evidence

Light on the left, dark on the right. Rows are the eight scenes, then the footer handoff.

- [1440 px](scenes-1440.jpg)
- [390 px](scenes-390.jpg)

## Checks

- `home.browser.cjs`, both themes: eight deep links, live theme toggle, drag, five viewport sizes, footer handoff, context loss and restore, reduced motion, ten architecture toggles, one canvas, and readable HTML without scripts or WebGL.
- 34 Node tests pass. 23 of 24 browser suites pass. `metadata.browser.cjs` needs Netlify redirects, so it fails on a local server and passes on the [deploy preview](https://deploy-preview-91--vairagakbari.netlify.app/home/). `home.browser.cjs` passes on both.
- `portfolio.browser.cjs` expected no button in the home header. It now allows the theme toggle.

## After merging main

`main` added the new headers (#68, #69), motion (#67) and later page work. The screenshots above show the merged build. The toggle now sits before Ask Vairag in the wide header and in the compact header below 1200 px, which had left it off the 3D home until this change.

- 35 Node tests pass. Every browser suite passes locally except `metadata` and `pages`, which check Netlify redirects.
- Five Lighthouse runs of `/home/` against `main`, local server: accessibility 100, CLS 0, worst TBT 54 ms on `main` and 50 ms merged, mobile LCP under 1 s in every run. Scroll p95 17 ms on both.
- `/home/#contact` LCP was not re-measured after the merge.

## Against the base branch

Measured before the merge. Base is `design/phase4-footer` (91806d3), which has a dark-only home. Local gzip server, headless Chrome on macOS.

| | Base | Night | Day |
|---|---:|---:|---:|
| Home transfer, 390 px | 368.5 KB | 369.8 KB | 369.8 KB |
| Scroll median / p95 | 16.7 / 16.8 ms | 16.7 / 16.8 ms | 16.7 / 16.7 ms |
| Canvases | 1 | 1 | 1 |
| Accessibility (min) | 100 | 100 | 100 |
| CLS (worst) | 0.0078 | 0.0048 | 0.0048 |
| TBT (worst) | 80 ms | 91 ms | 24 ms |
| Slow mobile loads of `/home/#contact` | 9 of 20 | 5 of 20 | 5 of 20 |

Raw results: [scroll](scroll.csv) (five alternating runs at 390 and 1440 px, with and without 4× CPU slowdown), [sizes](sizes.csv), [Lighthouse](lighthouse.csv) (five runs) and [the repeated contact runs](lcp-contact.csv).

**The 2.5 s LCP gate is not met on every run of `/home/#contact` on mobile.** Slow runs measure about 2.95 s and the rest about 0.75 s, on the base branch too. All other measured pages and profiles stay under 0.8 s.

## Limitations

- Chrome with emulated sizes only. No Safari, Firefox or physical phone.
- The scroll probe measures callback cadence, not GPU frame cost.
- Text over the scene tints is not machine checked for contrast. axe runs with background images removed.
- The About photo keeps its dark rim, which is more visible on paper.

## Reproduce

Needs playwright-core, Lighthouse, Chrome and `CHROME_PATH`. Serve this build at `PORTFOLIO_URL` and the base build at `BASE_URL`.

```sh
GALLERY_OFFLINE=1 node scripts/publish.cjs
node home.browser.cjs
node docs/qa/phase4/scenes/capture.cjs
node docs/qa/phase4/scenes/measure.cjs
node docs/qa/phase4/scenes/lcp-contact.cjs
```
