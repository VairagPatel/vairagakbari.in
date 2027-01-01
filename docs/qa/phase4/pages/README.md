# Experience, résumé, writing, gallery and error pages · #77

Built on `design/phase4-shell` (`main` plus the phone header #69 and footer #70).

[Draft PR](https://github.com/VairagPatel/vairagakbari.in/pull/96) · [Netlify preview](https://deploy-preview-96--vairagakbari.netlify.app/)

## What changed

- **Experience:** serif accent headline and one card per timeline entry. The rail, rack and scroll behaviour are unchanged. New print stylesheet. Dates and text are unchanged.
- **Résumé:** on screen, a timeline rail beside the dated rows, a link to the timeline and a download button below 1200 px, where the page header is hidden. The printed sheet is pixel-identical to the base, so the PDF was not regenerated.
- **Writing:** topic archives name their topic. Articles have a 62ch measure in system sans, a metadata row with a topic link, numbered contents, labelled code blocks that wrap and a print stylesheet. The Rydex drawing keeps the night palette, so its white labels are readable in the light theme. Addresses, titles and dates are unchanged.
- **Gallery:** previous and next inside the lightbox (buttons and arrow keys), the title in its caption, descriptions kept when a photo fails, and print shows all three milestones.
- **Error page:** Home, search and work on the first screen, with a pixel-art pin in place of the planet.
- **Social cards:** every route now uses the night palette and Inter 800 (`/work/` got the palette in #74).

## Captures

Light is on the left and dark on the right.

| Template | 390 px | 1440 px |
|---|---|---|
| Experience | [view](experience-390.jpg) | [view](experience-1440.jpg) |
| Résumé | [view](resume-390.jpg) | [view](resume-1440.jpg) |
| Writing index | [view](writing-390.jpg) | [view](writing-1440.jpg) |
| Topic archive | [view](topic-390.jpg) | [view](topic-1440.jpg) |
| Article with code and drawing | [view](article-390.jpg) | [view](article-1440.jpg) |
| Long article | [view](jtbd-390.jpg) | [view](jtbd-1440.jpg) |
| Gallery | [view](life-390.jpg) | [view](life-1440.jpg) |
| Invalid address | [view](notfound-390.jpg) | [view](notfound-1440.jpg) |

[Lightbox, focus return, missing photos and search from the error page](states.jpg). Printed pages: [résumé, experience and article](print-1.jpg), [long article and gallery](print-2.jpg).

## Routes

`routes.md` is reconciled with the build. `pages.browser.cjs` checks it both ways, so a new page or redirect cannot be left out.

| Baseline route | Where it was checked |
|---|---|
| `/experience/`, `/resume/`, `/life/`, `/writing/`, both topics, both articles, `/404.html` | Captures above, `pages.browser.cjs` and the older suites |
| `/`, `/?tour=…` | Step #72 and #76. Loads with its listed anchors here |
| `/home/`, architecture view | Step #73 |
| `/work/`, three case studies, comparison | Step #74 |
| `/lab/`, three demos, system design | Step #75 |
| `/ask/` | Step #76 |

For the routes that belong to other steps, this branch changes only their social cards.

## Checks

Run on a `deploy-preview`, offline build, served locally with `_redirects`.

- `node --test *.test.cjs`: 34 of 34 pass.
- Release check on the production build: passes (22 HTML pages, 18 sitemap entries).
- All 27 `*.browser.cjs` suites pass in one run. Three small fixes followed (error-page glow, lightbox button labels, a résumé landmark), and the affected suites (`pages`, `life`, `footer`, `metadata`, `navigation`, `resume`) passed again.
- `pages.browser.cjs` covers the route inventory in both directions, invalid nested addresses at 1440, 390 and 320 px, the lightbox with keyboard and focus return, missing images, long articles and print.
- Against the Netlify preview, `pages`, `life`, `writing`, `metadata` and `resume` pass, and invalid addresses return 404.
- axe, light and dark at 1440 and 390 px on the eight templates: the only finding left is a moderate `region` one on the compact header's logo (#69), which the base also has and this branch leaves alone.
- Résumé: the printed text, links and pixels match the base. `resume.browser.cjs` passes against the committed PDF.

## Speed

Lighthouse 13.9.1, median of three cold runs, shared base → this branch, both served locally without compression. Other sessions were using the machine. [All runs](lighthouse.csv).

| Page | Mobile LCP (ms) | Mobile TBT (ms) | Desktop LCP (ms) |
|---|---|---|---|
| `/experience/` | 1052 → 1204 | 8 → 14 | 344 → 348 |
| `/resume/` | 1204 → 1203 | 0 → 0 | 343 → 344 |
| `/writing/` | 1053 → 1052 | 75 → 25 | 302 → 283 |
| Rydex article | 1053 → 1052 | 27 → 32 | 303 → 304 |
| Jobs to Be Done article | 1052 → 1052 | 0 → 14 | 304 → 303 |
| `/life/` | 1352 → 1351 | 0 → 0 | 622 → 622 |
| `/404.html` | 1052 → 1051 | 41 → 0 | 343 → 341 |

Every page on this branch scores 100 for performance and accessibility with CLS 0, inside the LCP and TBT budgets. `/experience/` is about 150 ms later on mobile, probably because its new stylesheet is a separate request.

## Limitations

- Chrome only, at emulated sizes. No physical phone, Safari or Firefox.
- Print was checked with Chrome's print emulation and PDF output, not by hand in the print dialog.
- The local server has no Netlify image CDN. Captures and Lighthouse use the unresized source image instead.
- The résumé sheet stays white paper in both themes.
- Garba Night has drawn type in place of a photo, so the lightbox steps between two photos.
- `scripts/social.cjs` conflicts with #74. Take this version: it includes the `/work/` palette.

## Reproduce

Needs playwright-core, Chrome, `CHROME_PATH` and a server that applies `_redirects`. The print sheets need macOS.

```sh
npm ci
GALLERY_OFFLINE=1 CONTEXT=deploy-preview node scripts/publish.cjs
PORTFOLIO_URL=http://127.0.0.1:8080/ node pages.browser.cjs
PORTFOLIO_URL=http://127.0.0.1:8080/ node docs/qa/phase4/pages/capture.cjs
BASE_PORT=8081 PORT=8080 node docs/qa/phase4/pages/lighthouse.cjs
```
