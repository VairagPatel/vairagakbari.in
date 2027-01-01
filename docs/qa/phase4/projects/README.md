# Project discovery, case studies and comparison · #74

Branched from `design/phase4-themes` (#87).

## What changed

- `/work/`: the SnapCart, Rydex and Graph cards show problem, decision, limitation and outcome, pinned sources, and links to the evidence, lab, architecture mode and comparison. Other repositories are unchanged.
- Case studies: the same four headings under "At a glance" (`#problem`, `#decision`, `#limitation`, `#outcome`), then how it works, then `#evidence`. The proposed change is boxed and labelled as not in the reviewed code.
- Comparison: the same four rows first, then the proposal, role, state, failure case and evidence. Columns stack below 761 px.
- Gallery filters now carry through comparisons as well as case studies.
- Project and comparison social cards use the night palette.
- `config/project-evidence.json` has a new `outcome` field.

## Bugs fixed

- `/work/`: Reset did nothing and the theme toggle cleared the filters (from #66). The base branch now carries the same one-line fix; this branch extends its browser test.
- Case studies: the tour's `#evidence` link style made the whole evidence box look like a link (also on `main`).
- Comparison: the home scene's `section` style made every row a full screen tall, with narrow cells (also on `main`).

## Evidence

Light is on the left, dark on the right. The gallery shot stops after the three reviewed projects.

| | 390 px | 1440 px |
|---|---|---|
| Work | [view](work-390.jpg) | [view](work-1440.jpg) |
| SnapCart | [view](snapcart-390.jpg) | [view](snapcart-1440.jpg) |
| Rydex | [view](rydex-390.jpg) | [view](rydex-1440.jpg) |
| SAP Graph Explorer | [view](graph-390.jpg) | [view](graph-1440.jpg) |
| Comparison | [view](compare-390.jpg) | [view](compare-1440.jpg) |

## Checks

- 32 Node tests and 22 browser suites pass. `metadata.browser.cjs` was not run: it needs a Netlify preview.
- New `projects.browser.cjs`, at 1440, 390 and 320 px: each project from gallery to comparison, source, lab and back by keyboard; axe with no violations; card focus matches hover; long names; reading order; shareable anchors. GitHub pages are stubbed, so only source addresses are checked.

### Lighthouse 13.9.1, local server, three runs

Performance and accessibility were 100 in all 30 runs, and CLS 0.

| Page | Mobile LCP (ms) | Desktop LCP (ms) | Highest TBT (ms) |
|---|---|---|---:|
| `/work/` | 1206–1420 | 379–380 | 18 |
| `/work/snapcart/` | 1268–1275 | 339–340 | 22 |
| `/work/rydex/` | 1267–1302 | 284–345 | 51 |
| `/work/graph/` | 1265–1342 | 283–343 | 89 |
| `/work/compare/` | 1382–1507 | 283–370 | 0 |

### Transfer at 390 px

Gzip estimate of the local build: `/work/` 47.4 KB (ceiling 115 KB), case studies 43.4 KB, comparison 46.8 KB.

## Limitations

- The outcome sentences and the new headlines are new copy, drawn from the existing case studies. Please check them.
- No Netlify preview yet, so social metadata and redirects are unchecked.
- Chrome with emulated sizes only. Safari, Firefox and physical phones are untested.
- Headers, the floating search button, motion and the footer city belong to #67 to #71. The search button can sit over card edges.
- Lab pages are unchanged (#75). Return from a lab is by the browser's Back button.
- Each swap on the comparison adds a history entry, as before, so Back steps through earlier pairs.
