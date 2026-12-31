# Landing page · #72

A cinematic introduction, three projects, then the shared city footer. Built on the footer branch (#70) with the entrances and reveals from #67.

## Copy

All of it is already published on the site. The headline is the experience page's "I build tools for store and fulfillment teams", the line under it is the 3D home's opening sentence, and the project summaries are the Work gallery's. The mockup's "parcel by parcel" headline is newly written and has not been used.

## First viewport

| | Light | Dark |
|---|---|---|
| 1440 px | [view](first-light-1440.jpg) | [view](first-dark-1440.jpg) |
| 390 px | [view](first-light-390.jpg) | [view](first-dark-390.jpg) |
| 320 px | [view](first-light-320.jpg) | [view](first-dark-320.jpg) |

## Full page

| | Light | Dark |
|---|---|---|
| 1440 px | [view](full-light-1440.jpg) | [view](full-dark-1440.jpg) |
| 390 px | [view](full-light-390.jpg) | [view](full-dark-390.jpg) |
| 320 px | [view](full-light-320.jpg) | [view](full-dark-320.jpg) |

## Changes from before

- **Enter 3D Home** is the primary action, with direct **View work** and **Résumé** paths. "Skip to work" now goes to `/work/`.
- The portrait replaces the orbit drawing. Screens up to 900 px wide do not download it.
- `/` does not request the scene bundle. Title, description, share card and the tour addresses are unchanged.
- **Inherited fix:** the footer branch gives `<html>` the id `top`, so the 3D home's `#top h1` size applied to every page's heading. The rule is now `section#top h1`.

## Checks

- 34 Node tests, the release check and 24 browser suites pass. On the [preview of #90](https://deploy-preview-90--vairagakbari.netlify.app/), `landing.browser.cjs` and `metadata.browser.cjs` pass.
- `landing.browser.cjs`: first and repeat visit, keyboard activation and Back for all three actions, no scene requests, readable text at the start of the entrance without the web font, and the no-script page.
- axe reports no violations at 390 and 1440 px in either theme.

## Speed and size

Local gzip server, Lighthouse 13.9.1, medians of three cold runs ([all runs](lighthouse.csv)).

| Profile | Performance | Accessibility | LCP (ms) | CLS | TBT (ms) |
|---|---:|---:|---:|---:|---:|
| Mobile | 100 | 100 | 975 | 0 | 32 |
| Desktop | 100 | 100 | 325 | 0 | 0 |

Transfer after scrolling to the footer art: 52.9 KB at 390 px and 88.7 KB at 1440 px (ceiling 110 KB).

## Limitations

- Lighthouse was not run on the Netlify preview. Chrome on macOS with emulated sizes; no physical phone, Safari or Firefox.
- The floating search button sits over the tour links in the first viewport at 320 px. The compact header (#69) hides it there.
- The desktop floating header (#68) and compact header (#69) are separate branches and are not in these captures.

## Reproduce

Serve `site-output/` on port 8080.

```sh
GALLERY_OFFLINE=1 node scripts/publish.cjs
PORTFOLIO_URL=http://127.0.0.1:8080/ node landing.browser.cjs
node docs/qa/phase4/landing/capture.cjs
```
