# Tours, Ask Vairag and search · #76

The recruiter and engineering tours, `/ask/` and search now use the same signposts: where you are, what comes next, the evidence, and a way back.

## Journeys

| Surface | What it shows | Where it leads | What Back restores |
|---|---|---|---|
| Recruiter tour | Role, ELUNO, Rydex, Résumé, Contact | One link per step, search, exit | The same step, focus on the link followed |
| Engineering tour | Design, Boundary, Failure, Source | One link per step, search, exit | The same step, focus on the link followed |
| Search | Results grouped by destination | Case study, evidence, lab, scenario, architecture, page | The search, its words, mode and selected row |
| `/ask/` | Answers grouped by destination | Case study, evidence, live example | The same answer or open question, focus on the link followed |

Destinations, in order: SnapCart, Rydex, SAP Graph Explorer, Experience and résumé, Tours and comparisons. Search also has Writing, Site pages, 3D portfolio and More projects. The list lives once, in `scripts/palette/build.cjs`.

## How it works

- **Progress and skip.** A labelled step bar replaces the dots. Every step is a link, so any of them can be skipped to.
- **Next, Back, Finish.** "Up next: …" names the following step. Nothing advances by itself.
- **Exit.** Returns to the home section or site page the tour was opened from, otherwise `/`. Only listed addresses are accepted.
- **Focus.** A new step starts at its heading. The tour bar has its own search button, and Escape returns to it.
- **Search.** With words typed, the best match's group comes first. Each group lists its evidence links.
- **No match.** Nothing is selected and Enter does nothing. "Browse instead" offers Projects, Ask Vairag, Lab and Contact.
- **Ask.** Each answer names its destination and links to its evidence. A miss or a private question lists the destinations and Contact.

`/ask/` has one new anchor per destination: `#faq-snapcart`, `#faq-rydex`, `#faq-graph`, `#faq-experience` and `#faq-tours`. The older anchors stay. They are not in the `/ask/` row of `routes.md`, because #77 rewrites that line.

## Public-source boundary

- No new sources and no change to `match.js` or the worker. Unknown words still fail closed.
- The new search "Evidence" rows come from `work/evidence.json`, which is already published.
- Typed words reach `history.state` only when they matched published pages. Unmatched words are never stored.
- Ask stores the ID of the reviewed answer and the link followed, never the typed question.

## Captures

Each sheet shows 1440 and 390, light and dark.

| Surface | Sheet |
|---|---|
| Tours | [view](tours.jpg) |
| Search | [view](search.jpg) |
| Ask Vairag | [view](ask.jpg) |

## Checks

- `connected.browser.cjs` covers the #76 acceptance list: both tours at 1440 by keyboard and at 390 and 320 by touch, skip, Back, Exit and evidence round trips, each project from search to a live example and back, misses, Escape, restored focus and scroll position, grouped Ask answers, axe in both themes, and no scripting.
- 35 Node tests, the release check and all 27 browser suites pass on a local build. The tour, navigation, header and example suites were run again after the last layout change.
- On the [Netlify preview](https://deploy-preview-97--vairagakbari.netlify.app/) of the first commit, the `connected`, `tours`, `journeys`, `ask`, `commands`, `examples`, `navigation`, `portfolio` and `metadata` suites pass. `header.browser.cjs` stops at #69's outside-tap step. The same tap also left the menu open on #95's own preview, and the suite passes locally. Cause not found.
- Updated for the new behaviour: `examples.browser.cjs`, `header.browser.cjs`, `navigation.browser.cjs` and one new case in `portfolio.test.cjs`.

## Speed against the base

Local server, Lighthouse 13.9.1, medians of three, base → branch ([runs](lighthouse.csv), [script](lighthouse.cjs)). Performance and accessibility are 100 on every run of both.

| Page | Profile | LCP (ms) | CLS | TBT (ms) |
|---|---|---:|---:|---:|
| `/` | mobile | 1202 → 1202 | 0 → 0 | 13 → 12 |
| `/?tour=recruiter&step=2` | mobile | 1202 → 1202 | 0 → 0 | 0 → 0 |
| `/?tour=recruiter&step=2` | desktop | 329 → 331 | 0 → 0 | 0 → 0 |
| `/ask/` | mobile | 1201 → 1202 | 0 → 0 | 8 → 12 |
| `/ask/` | desktop | 323 → 323 | 0.045 → 0 | 0 → 0 |
| `/work/` | mobile | 1353 → 1352 | 0 → 0 | 22 → 16 |
| `/home/` | mobile | 1053 → 1052 | 0 → 0 | 32 → 50 |

All within the gates (LCP 2500 ms, CLS 0.1, TBT 100 ms). Two figures are noise:

- `/ask/` desktop shifts by 0.045 on some runs of both builds (two of three on the base, one of three on the branch).
- `/home/` blocking time swings widely. Seven more runs of each gave medians of 59 ms on the base and 35 ms on the branch.

## Added transfer

Gzipped, base → branch.

| File | Bytes |
|---|---|
| `commands.js` (every page) | 7127 → 8235 |
| `/` (holds the tour template) | 15210 → 15653 |
| `tours.js` | 2145 → 2988 |
| `/ask/` | 17231 → 17466 |
| `ask/ask.js` | 1417 → 2019 |
| `ask/ask.css` | 1139 → 1372 |

## Also fixed

- The 3D home's `#skills` rule also matched the Ask FAQ's `details#skills` and padded it by about 400 px.
- The ELUNO tour step linked to the top of `/experience/`. It now opens `#inventory`.

## Behaviour to check at review

- Back now reopens search after any destination, not only demos, tours and comparisons.
- Search now restores the typed words when they matched something. Before, it kept no free-form input.
- `/ask/` says it keeps no history. It still stores no question, but Back now reopens the last reviewed answer you followed.

## Limitations

- Chrome only, at emulated sizes. Not tried on a physical phone, in Safari or Firefox, or with a screen reader.
- Speed figures are from a local server, not the preview.
- The other open Phase 4 branches (#72 to #75 and #77) are not in this base.
