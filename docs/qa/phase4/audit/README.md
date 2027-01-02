# Redesign audit · #78

**Status: partial, 2 January 2027.** The Mac slept and then restarted during the last runs. Anything marked "pending" has not been measured on the audited build.

## Builds

| Name | Commit | Where |
|---|---|---|
| Baseline (post-Phase 3) | 200127f | [preview of #85](https://deploy-preview-85--vairagakbari.netlify.app/), built locally too |
| Before | main at 72aa415 | built locally |
| Audited | this branch at beedd6d | built locally, and [a pinned preview](https://6b380384099973872581cc5b--vairagakbari.netlify.app/) |

macOS 26.6.1 on an Apple M2 Pro, Chrome 159.0.8154.113, playwright-core 1.66.1, axe-core 4.14.1, Lighthouse 13.9.1. Every phone and zoom size is an emulated viewport.

## Found and fixed

| Finding on main | Fix |
|---|---|
| Reaching the content took up to 11 Tab presses on the shared header | A skip link on every page with that header |
| Selected architecture step had 4.34:1 contrast in the light theme | Darker accent text for the pressed step |
| The 3D home's scene counter sat outside every landmark | Marked `aria-hidden`, as it is decoration |
| Phone header logo sat outside every landmark | Fixed in #101, which is in this branch |
| `projects` browser suite failed on main | Fixed in #101 |

The `/.netlify/images` 404s in the raw findings come from the local server, which has no Netlify image service. That path still has to be confirmed on the preview.

## Before and after

| Check | Before | Audited build |
|---|---|---|
| Node tests | 35 of 35 | 35 of 35 |
| Production release check | pass | pass: 116 files, 22 HTML pages, 18 sitemap entries, 51 external destinations |
| Browser suites, local | 31 of 33 (`pages`, `projects`), tree 844dfff | 33 of 33 |
| Internal links | 176, 0 broken | 196, 0 broken |
| Full axe, keyboard and anchor pass | [before-main.txt](before-main.txt) | pending: the results were lost in the restart |
| Browser suites on the pinned preview | not run | pending: 10 passed, then the Mac slept |
| Lighthouse medians | pending | pending |
| Transfer, CLS, frame timing, idle footer | pending | pending |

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

### Route coverage against the baseline

The same 23 HTML pages, 13 redirects and 18 sitemap entries. The only id gone is `blue` on the 404 page, a gradient in the old artwork.

### Other probes, on the branch before the fixes

- Touch targets: axe's target-size rule found nothing small on 23 routes at 390 px.
- WebGL failure on `/home/`: all eight scene headings readable at 390 and 1440 px, no errors.
- Scripts off: 22 routes usable.
- Printed résumé: one page with no site chrome, in both themes.

## Screenshots

Baseline beside the audited build, light theme then dark.

![Light 1](sheet-light-1.jpg)
![Light 2](sheet-light-2.jpg)
![Light 3](sheet-light-3.jpg)
![Dark 1](sheet-dark-1.jpg)
![Dark 2](sheet-dark-2.jpg)
![Dark 3](sheet-dark-3.jpg)

## Not tested

Physical phones, a real screen reader, Safari and Firefox. 200% zoom is emulated with a smaller viewport at a device scale of 2.
