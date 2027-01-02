# Redesign audit · #78

**Status: partial, 2 January 2027.** Lighthouse and the performance measurements are still pending. Netlify started answering `503 usage_exceeded` for the live site and every preview at about 13:46 IST, so what remains is measured on local builds.

## Builds

| Name | Commit | Where |
|---|---|---|
| Baseline (post-Phase 3) | 200127f | built locally; [preview of #85](https://deploy-preview-85--vairagakbari.netlify.app/) |
| Before | main at 72aa415 | built locally |
| Audited | this branch at beedd6d | built locally; [pinned preview](https://6b380384099973872581cc5b--vairagakbari.netlify.app/) |

macOS 26.6.1 on an Apple M2 Pro, Chrome 159.0.8154.113, playwright-core 1.66.1, axe-core 4.14.1, Lighthouse 13.9.1. Every phone and zoom size is an emulated viewport.

## Found and fixed

| Finding on main | Fix |
|---|---|
| Reaching the content took up to 11 Tab presses on the shared header | A skip link on every page with that header |
| The selected architecture step had 4.34:1 contrast in the light theme | Darker accent text for the pressed step |
| The 3D home's scene counter sat outside every landmark | Marked `aria-hidden`, as it is decoration |
| The phone header logo sat outside every landmark | Fixed in #101, which is in this branch |
| The `projects` browser suite failed on main | Fixed in #101 |

## Before and after

| Check | Before | Audited build |
|---|---|---|
| Node tests | 35 of 35 | 35 of 35 |
| Production release check | pass | pass: 116 files, 22 HTML pages, 18 sitemap entries, 51 external destinations |
| Browser suites, local | 31 of 33 (`pages`, `projects`), tree 844dfff | 33 of 33 |
| Browser suites, pinned preview | not run | 19 of 33 passed, then the site went down (below) |
| axe, all rules, 182 page checks | region and contrast violations | 0 violations |
| Contrast with background images removed | 1 failure, 4.34:1 | 0 failures |
| Keyboard, 104 passes | 0 traps (weaker trap test) | 0 traps; no stop covered, off screen or unmarked |
| Internal links | 176, 0 broken | 196, 0 broken |
| Anchors visible after navigating, 144 visits | 0 hidden | 0 hidden |
| Lighthouse medians | pending | pending |
| Transfer, CLS, frame timing, idle footer | pending | pending |

The grouped findings are in [before-main.txt](before-main.txt) and [after.txt](after.txt). The audit loads 26 addresses at 1440x900, 390x844, 320x568, and at 720x450 and 640x360 with a device scale of 2 to stand in for 200% zoom, in the light theme, plus the first two sizes in the dark theme, all with reduced motion.

The skip link moved focus into the content on 88 keyboard passes. The other 16 are four addresses (two tour steps, `/home/#contact` and the architecture view) where the first Tab already lands inside the content.

What is left in `after.txt` is not a defect of the build: the `/.netlify/images` 404s come from the local server, which has no Netlify image service (the pinned preview answered 200 with a WebP image while it was up), and the tall fixed elements are the 3D stage and the experience timeline, by design.

### Preview suites

Passed: `ask`, `city`, `commands`, `compare`, `connected`, `contact`, `delivery`, `desktop-header`, `examples`, `footer`, `gallery`, `graph`, `header`, `home`, `journeys`, `lab`, `landing`, `life`, `metadata`.

Not verified on the preview: `motion`, `navigation`, `pages`, `portfolio`, `projects`, `resume`, `routing`, `rydex`, `scenes`, `simulation`, `skills`, `theme`, `tours`, `writing`. The ones that ran did so after the preview began answering 503. All of them pass locally.

### Tab presses before the content, 1440 / 390 px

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

In the audited build the first Tab shows the skip link on the shared-header pages, and the next one after using it lands inside the content. `desktop-header.browser.cjs` checks this on every route.

### Route coverage against the baseline

The same 23 HTML pages, 13 redirects and 18 sitemap entries. The only id gone is `blue` on the 404 page, a gradient in the old artwork.

### Other probes

On the audited build ([probes.json](probes.json)):

- Touch targets: axe's target-size rule found nothing small on 23 routes at 390 px.
- WebGL failure on `/home/`: all eight scene headings readable at 390 and 1440 px, no errors.
- Scripts off: 22 routes usable.
- Printed résumé: one page with no site chrome, in both themes.

## Left as is

- Two relations in the class diagram on `/system-design.html` carry `aria-label` on a plain `div`, which axe marks for review. The baseline has the same two.
- At 1200 px and wider the shared header hides each case study's "← All projects" link. This is already so on main; visitors go back through Work.

## Screenshots

Baseline beside the audited build, light theme then dark.

![Light 1](sheet-light-1.jpg)
![Light 2](sheet-light-2.jpg)
![Light 3](sheet-light-3.jpg)
![Dark 1](sheet-dark-1.jpg)
![Dark 2](sheet-dark-2.jpg)
![Dark 3](sheet-dark-3.jpg)

## Not tested

Physical phones, a real screen reader, Safari and Firefox.
