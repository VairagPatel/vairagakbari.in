# Footer and pixel-art skyline · #70

**Status: still frames approved by the owner on 1 January 2027.** Nothing is animated in these stills. Motion (#71) is in [footer-motion](../footer-motion/README.md).

## Stills

Light is on the left, dark on the right.

| | 320 px | 390 px | 1440 px |
|---|---|---|---|
| Full | [view](full-320.jpg) | [view](full-390.jpg) | [view](full-1440.jpg) |
| Compact | [view](compact-320.jpg) | [view](compact-390.jpg) | [view](compact-1440.jpg) |

The floating search button is hidden in these frames. On a live page it overlaps the lower right of the art.

## What ships

- `scripts/footer.cjs` adds the footer to every built page. It is plain HTML, so links work without scripts. Contact addresses are read from the home contact scene, and the build fails if a directory link leaves the sitemap.
- The compact form (no invitation, shorter art) is on the 3D home, Lab, system design, Ask, comparison and campus gallery. Every other page has the full form.
- It replaces the two-link footers on system design and the campus gallery. The landing keeps its caption strip at the foot of the first screen, with the footer below it.
- The footer is hidden in print, so the résumé prints as before.

## Art and provenance

Original work, drawn as rectangles in `scripts/skyline.cjs`, including the 3×5 letters. No image, font or third-party sprite is used or traced. It grew from the #65 city sketch: a metro over a Bengaluru-style skyline, a SnapCart storefront and scooter, a Rydex car inside its pickup radius, and an office whose lit windows form an order graph. Run `node scripts/skyline.cjs` after changing it.

Day and night have separate palettes. There is one wide (640×128) and one phone (360×128) drawing for each. Each part is its own SVG group, so #71 can move `scooter` and `ride` and light the graph's `node-` and `link-` groups.

## Sizes

| File | Bytes | gzip | Brotli |
|---|---:|---:|---:|
| `city-day.svg` | 21,147 | 5,298 | 4,065 |
| `city-night.svg` | 22,346 | 5,599 | 4,154 |
| `city-day-narrow.svg` | 16,112 | 4,151 | 3,231 |
| `city-night-narrow.svg` | 16,107 | 4,149 | 3,254 |
| `footer.css` (inlined) | 5,559 | 1,775 | 1,460 |

A visitor downloads one drawing, about 4 to 6 KB compressed, against the 25 KB ceiling. The markup and CSS add about 1.7 KB compressed to each page.

The drawing is lazy-loaded, its height is reserved, and the other theme's file is not requested until the theme changes. On short pages the browser counts the footer as near and loads it straight away.

## Checks

- 34 Node tests and the production release check pass.
- 21 of 22 browser suites pass. `metadata.browser.cjs` needs Netlify redirects and returns 404 on a local server, as it did before this change.
- `footer.browser.cjs` on 20 routes: links without scripts at 320, 390 and 1440 px, no cropped or under-44 px links, no horizontal overflow, the three project scenes inside the visible art, one drawing requested, no layout shift as it loads, and hidden in print.
- `theme.browser.cjs`: no axe contrast violations or overflow with the footer present. That test drops background images, so text over the sky gradient is not machine checked.
- `navigation.browser.cjs` and `resume.browser.cjs` now look for their links inside `main`, because the footer repeats them.

## Speed against the theme branch (#87)

Local uncompressed server, Lighthouse 13.9.1, medians of three runs. Accessibility is 100 and performance 100 in every row.

| Page | Profile | LCP base → footer (ms) | CLS base → footer | Transfer base → footer (KB) |
|---|---|---:|---:|---:|
| `/` | mobile | 1232 → 1278 | 0 → 0 | 87 → 110 |
| `/work/` | mobile | 1415 → 1437 | 0 → 0 | 105 → 112 |
| `/lab/rydex/` | mobile | 1064 → 1205 | 0.058 → 0.020 | 97 → 120 |
| `/lab/rydex/` | desktop | 291 → 324 | 0.023 → 0.021 | 97 → 126 |
| `/writing/` | mobile | 1117 → 1285 | 0 → 0 | 59 → 82 |
| `/home/#contact` | mobile | 905 → 1053 | 0.003 → 0.008 | 820 → 843 |

Do not compare these transfer figures with the #65 ceilings, which were measured compressed.

## Limitations

- Chrome with emulated sizes only. Safari, Firefox and physical phones are untested.
- At 390 px one art pixel is two screen pixels. At 320 px and some in-between widths the scale is fractional, so pixel edges are slightly uneven.
- Guided tour steps replace the page body, so they have no footer.
- The scroll probe was not rerun.
- Evidence comes from local builds. See the draft PR for the Netlify preview.

## Reproduce

Needs playwright-core 1.66.1, Chrome and `CHROME_PATH`.

```sh
GALLERY_OFFLINE=1 node scripts/publish.cjs
python3 -m http.server 8080 -d site-output
node footer.browser.cjs
node docs/qa/phase4/footer/capture.cjs
```
