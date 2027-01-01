# Footer city motion · #71

**Status: waiting for review.** Builds on the still city in [footer](../footer/README.md) (#88). The approved drawing is unchanged: all four files render to the same pixels as before.

## What moves

One sequence of 6 seconds, played once when at least half of the drawing is on screen.

| Landmark | Motion | Link |
|---|---|---|
| Rydex | The car leaves to the right and returns to its pickup from the left | `/work/rydex/` |
| SnapCart | The courier rides from the shop to the office door and back | `/work/snapcart/` |
| SAP Graph Explorer | Four windows and the three links between them light in order | `/work/graph/` |

- **Replay** is a button beside the project links. Nothing loops and nothing replays by itself.
- **Off screen or in a hidden tab** the sequence pauses and continues from the same moment.
- **Reduced motion:** the still picture, no replay button, and nothing extra fetched.
- **Theme or width change:** the drawing is swapped under the running sequence, which does not restart.
- **Without scripts:** the still picture and all links.

Each landmark is a link over the art with a label on hover and focus. The same three links are written out above the art, which is what touch visitors read. The art itself stays hidden from assistive technology and out of the tab order.

## How

`portfolio/city/footer.js` reads the drawing the page already downloaded, places it inline and animates its groups with the Web Animations API. It sets no timers and requests no frames. `scripts/skyline.cjs` now draws the car, its pickup ring, its pin and each part of the graph as separate groups.

The #67 rules are followed: motion runs once, and reduced motion and hidden tabs are respected. This branch does not depend on #89.

## Recordings

Each shows the first run and one replay.

| | Day | Night |
|---|---|---|
| Desktop, 1440 px | [recording](day-desktop.mp4) | [recording](night-desktop.mp4) |
| Phone, 390 px | [recording](day-phone.mp4) | [recording](night-phone.mp4) |

[Keyboard activation](keyboard.mp4): Tab and Enter on each of the three landmarks, then on each of the three text links.

![Desktop frames](frames-desktop.jpg)
![Phone frames](frames-phone.jpg)

## Checks

- 34 Node tests and the production release check pass.
- 22 of 23 browser suites pass. `metadata.browser.cjs` needs Netlify redirects and returns 404 on a local server, as before.
- `city.browser.cjs` covers: no start before the art is on screen; pause off screen and when hidden; ten viewport entries reusing the same nine animations with no new timers or frame requests; one deliberate replay; theme, width and reduced-motion changes mid-sequence; a finished scene matching the still picture (under 0.5% of pixels differ); and names, 44 px targets, labels and keyboard activation for all links.
- `footer.browser.cjs` now allows the second read of the same drawing, which comes from cache. Its other checks are unchanged.
- Art (all four files), CSS and script total about 23 KB gzipped against the 25 KB ceiling. A visitor downloads one drawing, about 10 KB with the CSS and script.

## Against the still footer

[Output](compare.csv): the footer is scrolled into view and watched for 6.5 s. Medians of five alternating runs; frame intervals from one separate run. Phones have a 4× CPU slowdown. The local server does not compress.

| Page | Size | Transfer still → motion (bytes) | Main thread during 6.5 s (ms) | Frame p95 (ms) |
|---|---|---:|---:|---:|
| `/work/` | desktop | 135,505 → 145,715 | 4 → 10 | 16.8 → 16.7 |
| `/lab/rydex/` | desktop | 128,138 → 138,348 | 2 → 8 | 16.7 → 16.8 |
| `/work/` | phone | 130,470 → 140,680 | 17 → 31 | 16.8 → 16.7 |
| `/lab/rydex/` | phone | 123,103 → 133,313 | 12 → 27 | 16.7 → 16.7 |

The extra 10 KB is uncompressed script, CSS and markup. No animation is left running afterwards. Main-thread time does not include painting done on other threads.

## Lighthouse

Lighthouse 13.9.1, medians of three cold runs ([all runs](lighthouse.csv)). Accessibility and performance are 100 in every run.

| Page | Profile | LCP still → motion (ms) | CLS still → motion | TBT still → motion (ms) |
|---|---|---:|---:|---:|
| `/work/` | mobile | 1420 → 1203 | 0 → 0 | 19 → 16 |
| `/work/` | desktop | 379 → 323 | 0 → 0 | 0 → 0 |
| `/lab/rydex/` | mobile | 1534 → 1203 | 0 → 0 | 0 → 0 |
| `/lab/rydex/` | desktop | 323 → 324 | 0.021 → 0.021 | 0 → 0 |
| `/writing/` | mobile | 1271 → 1116 | 0 → 0 | 10 → 15 |
| `/writing/` | desktop | 339 → 301 | 0 → 0 | 0 → 0 |

Read this as no regression. The animation starts only after scrolling, which Lighthouse does not do, so the lower LCP figures are not a gain from this change.

## Limitations

- Chrome on macOS with emulated sizes. No Safari, Firefox or physical phone.
- No Netlify preview yet.
- The floating search button covers part of the office, and the courier passes behind it, on phones and on short pages. #69 hides that button below 1200 px.
- The metro stays still. #71 asks for three interactions.
- The 3D home keeps the night drawing until #73.
- Phone art height is rounded to a whole pixel so the animated copy lines up with the picture. Browsers without CSS `round()` may shift by under a pixel when motion starts.

## Reproduce

Needs playwright-core 1.66.1, Lighthouse 13.9.1, Chrome and `CHROME_PATH`. Serve this branch's `site-output/` on port 8371 and a build of `design/phase4-footer` on 8372.

```sh
GALLERY_OFFLINE=1 node scripts/publish.cjs
export PORTFOLIO_URL=http://127.0.0.1:8371/ STILL_URL=http://127.0.0.1:8372/
node city.browser.cjs
node docs/qa/phase4/footer-motion/capture.cjs
node docs/qa/phase4/footer-motion/compare.cjs
node docs/qa/phase4/footer-motion/lighthouse.cjs
```
