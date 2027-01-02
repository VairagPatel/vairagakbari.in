# Redesign audit · #78

Run on 2 January 2027. Every result here is from a local build or from the preview before it went down. Physical phones and screen readers were not used.

During the preview suite run, at about 13:46 IST, Netlify began answering `503 usage_exceeded` for the live site and every preview. The later work could not be checked on a preview.

## Builds

| Name | Commit | Where |
|---|---|---|
| Baseline (post-Phase 3) | 200127f | built locally |
| Before | main at 72aa415 | built locally |
| Measured | beedd6d | built locally and as [a pinned preview](https://6b380384099973872581cc5b--vairagakbari.netlify.app/) |
| Final | a1b728e, with the compare fix and main at aa81c9d | built locally only |

macOS 26.6.1 on an Apple M2 Pro, Chrome 159.0.8154.113, playwright-core 1.66.1, axe-core 4.14.1, Lighthouse 13.9.1, Node 26.13.1. Every phone, tablet and zoom size is an emulated viewport.

## Found and fixed

| Finding | Fix |
|---|---|
| Reaching the content took up to 11 Tab presses on the shared header | A skip link on every page with that header |
| The selected architecture step had 4.34:1 contrast in the light theme | Darker accent text for the pressed step |
| The 3D home's scene counter sat outside every landmark | Marked `aria-hidden`, as it is decoration |
| `/work/compare/` shifted by 0.36 on desktop: the new footer showed before the comparison arrived, then jumped | The comparison holds a screen of height while loading; `compare.browser.cjs` checks it |
| The phone header logo sat outside every landmark | Fixed in #101, which is in this branch |
| The `projects` browser suite failed on main | Fixed in #101 |
| Two class-diagram labels on plain `div`s, also in the baseline | Fixed on main in #103, merged here |

## Not fixed

- **`/home/#contact` is sometimes slow on mobile.** 3 of 13 Lighthouse runs had an LCP of 3.17 s, over the 2.5 s budget; the other 10 had 0.90 s. The baseline was slow as often, 3 of 13, at 2.72 s. Lighthouse records no LCP element for the slow runs.
- **Layout shift on `/ask/` when scripts arrive late:** 0.34 to 0.47 on phone and tablet windows. The baseline shifts by the same amount.
- **Layout shift on `/system-design.html` when the transcript collapses:** 0.32 at 1024x1366 (baseline 0.15) and 0.07 at 1920x1080 (baseline 0). It is 0 at 1440x900, 820x1180 and on phones. The page holds the open transcript below a fixed gap until `routing.js` closes it, and in the redesign that gap ends inside taller windows. A larger gap only lowered the figures to 0.29 and 0.04; removing the shift means changing how the walkthrough loads.
- **`/` transfers 110.0 KB at 1440 px after scrolling,** level with the 110 KB ceiling. The ceiling was set at 390 px, where it transfers 69.9 KB.
- At 1200 px and wider the shared header hides each case study's "← All projects" link. This is already so on main; visitors go back through Work.

## Checks

| Check | Before | Final |
|---|---|---|
| Node tests | 35 of 35 | 36 of 36 (#103 adds one) |
| Production release check | pass | pass: 116 files, 22 HTML pages, 18 sitemap entries, 51 external destinations |
| Browser suites, local | 31 of 33 (`pages`, `projects`), tree 844dfff | 33 of 33 |
| axe, all rules, 182 page checks | region and contrast violations | 0 violations |
| Contrast with background images removed | 1 failure, 4.34:1 | 0 failures |
| Keyboard, 104 passes | 0 traps (weaker trap test) | 0 traps; no stop covered, off screen or unmarked |
| Internal links | 176, 0 broken | 196, 0 broken |
| Anchors visible after navigating | 144, 0 hidden | 144, 0 hidden |

Grouped audit findings: [before-main.txt](before-main.txt) and [after.txt](after.txt). The audit loads 26 addresses at 1440x900, 390x844, 320x568, and at 720x450 and 640x360 with a device scale of 2 to stand in for 200% zoom, in the light theme, plus the first two sizes in the dark theme, all with reduced motion. The tall fixed elements it lists are the 3D stage and the experience timeline, by design. The `/.netlify/images` 404s it lists happen only on the local server; the preview answered that path with a WebP image.

## Lighthouse

Medians of three cold runs, baseline → measured build, alternating, on local servers with gzip and a quiet Mac. The compare fix and #103 came after these runs: the fix changes no page measured here, and #103 only adds roles to labelled elements. Accessibility was 100 in every run. Best practices was 100, or 96 on `/work/`, `/resume/` and the article in both builds. Performance was 100 for every median except the baseline's 99 on mobile `/lab/rydex/`. No run of the measured build had CLS over 0.1 or TBT over 100 ms.

| Page | Mobile LCP ms | Mobile CLS | Mobile TBT ms | Desktop LCP ms | Desktop CLS |
|---|---|---|---|---|---|
| `/` | 752 → 1052 | 0.002 → 0 | 0 → 8 | 203 → 382 | 0 → 0 |
| `/work/` | 960 → 1052 | 0 → 0 | 0 → 16 | 203 → 283 | 0 → 0 |
| `/work/snapcart/` | 752 → 1052 | 0 → 0 | 0 → 13 | 202 → 283 | 0 → 0 |
| `/lab/rydex/` | 903 → 1053 | 0.065 → 0 | 0 → 9 | 242 → 284 | 0.023 → 0 |
| `/home/` | 662 → 903 | 0.008 → 0 | 2 → 25 | 177 → 300 | 0.002 → 0 |
| `/home/#contact` | 661 → 903 | 0.008 → 0 | 1 → 7 | 178 → 689 | 0.002 → 0 |
| `/writing/rydex-nearby-search/` | 752 → 903 | 0 → 0 | 0 → 15 | 203 → 259 | 0 → 0 |
| `/experience/` | 659 → 1053 | 0.047 → 0 | 0 → 12 | 177 → 283 | 0 → 0 |
| `/resume/` | 752 → 1052 | 0 → 0 | 0 → 7 | 203 → 283 | 0 → 0 |

LCP is later than the baseline on every page, and inside the 2.5 s budget except for the slow `/home/#contact` runs above. All runs: [lighthouse.csv](lighthouse.csv) and ten more mobile runs of each 3D home address in [lighthouse-home.csv](lighthouse-home.csv).

These medians are not comparable with the [Phase 3 baseline table](../README.md), which was measured over the network on a preview.

## Transfer, layout shift, frames and idle work

Same-origin gzip transfer at 390 px, baseline → measured build:

| Page | On load KB | After scrolling KB | Ceiling KB |
|---|---|---|---|
| `/` | 17.8 → 61.4 | 17.8 → 69.9 | 110 |
| `/work/` | 20.5 → 63.2 | 20.5 → 71.7 | 115 |
| `/lab/rydex/` | 23.1 → 67.2 | 23.1 → 75.7 | 120 |
| `/home/#contact` | 328.0 → 374.5 | 328.0 → 378.8 | 420 |

- **Layout shift** on a normal load was 0 on phones. On desktop it was at most 0.03, except `/work/compare/` at 0.36, which is 0 on the final build ([measure-compare.csv](measure-compare.csv)).
- **Scrolling:** 95th percentile frame interval 16.7 to 16.8 ms on every route, phones with a 4x slower CPU. Budget 20 ms.
- **Idle at the footer:** pages without 3D asked for no animation frames and used at most 0.3 ms of main thread per second, and 1.3 on `/life/`, which has one running animation in both builds.
- **3D home at the footer:** both builds keep rendering at 60 frames per second. Median main-thread ms per second, three runs:

| Page | Phone, 4x slower CPU | Desktop |
|---|---|---|
| `/home/` | 20 → 12 | 86 → 89 |
| `/home/#contact` | 24 → 13 | 75 → 90 |

All routes: [measure.csv](measure.csv) and [measure-home.csv](measure-home.csv). The local server sends the source image where Netlify would resize it, so `/experience/` weighs more here than on Netlify, in both builds.

## Preview suites

On the pinned preview these passed: `ask`, `city`, `commands`, `compare`, `connected`, `contact`, `delivery`, `desktop-header`, `examples`, `footer`, `gallery`, `graph`, `header`, `home`, `journeys`, `lab`, `landing`, `life`, `metadata`.

Not verified on a preview: `motion`, `navigation`, `pages`, `portfolio`, `projects`, `resume`, `routing`, `rydex`, `scenes`, `simulation`, `skills`, `theme`, `tours`, `writing`. None of them ran before the preview began answering 503.

## Keyboard

Tab presses before the content, 1440 / 390 px:

| Page | Baseline | Before |
|---|---|---|
| `/work/` | 3 / 3 | 9 / 4 |
| `/work/snapcart/` | 2 / 2 | 9 / 4 |
| `/lab/rydex/` | 3 / 3 | 9 / 4 |
| `/ask/` | 3 / 3 | 9 / 4 |
| `/experience/` | 2 / 2 | 9 / 4 |
| `/writing/rydex-nearby-search/` | 4 / 4 | 10 / 4 |
| `/system-design.html` (had a skip link) | 6 / 6 | 10 / 5 |
| `/resume/` | 3 / 3 | 11 / 6 |
| `/life/` | 2 / 2 | 9 / 4 |
| `/home/` (had a skip link) | 14 / 5 | 11 / 5 |

Now the first Tab shows the skip link, and the next one after using it lands inside the content; `desktop-header.browser.cjs` checks this on every route with the shared header. In the audit it worked on 88 passes. The other 16 are four addresses (two tour steps, `/home/#contact` and the architecture view) where the first Tab already lands inside the content.

## Route coverage against the baseline

The same 23 HTML pages, 13 redirects and 18 sitemap entries. The only id gone is `blue` on the 404 page, a gradient in the old artwork.

## Other probes

- Touch targets: axe's target-size rule found nothing small on 23 routes at 390 px.
- WebGL failure on `/home/`: all eight scene headings readable at 390 and 1440 px, no errors.
- Scripts off: 22 routes usable.
- Printed résumé: one page with no site chrome, in both themes.

Results: [probes.json](probes.json).

## Screenshots

Baseline beside the measured build, light theme then dark.

![Light 1](sheet-light-1.jpg)
![Light 2](sheet-light-2.jpg)
![Light 3](sheet-light-3.jpg)
![Dark 1](sheet-dark-1.jpg)
![Dark 2](sheet-dark-2.jpg)
![Dark 3](sheet-dark-3.jpg)

## Not tested

Physical phones, a real screen reader, Safari and Firefox.

## Run it again

The scripts need `playwright-core`, `axe-core` and `lighthouse`, and `CHROME_PATH`. Serve a build with `node docs/qa/phase4/audit/serve.cjs <site dir> <port>`, then:

- `audit.cjs`, `probes.cjs`: `PORTFOLIO_URL`.
- `lighthouse.cjs`, `measure.cjs`, `capture.cjs`: `BUILDS="name=url name=url"`.
- `sweep.cjs <url>` and `shift.cjs <url>`: layout shift with late scripts.
