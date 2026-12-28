# Phase 3 visitor audit · #56

[Full audit on #83](https://deploy-preview-83--vairagakbari.netlify.app/) · [WebGL recovery on #85](https://deploy-preview-85--vairagakbari.netlify.app/home/?architecture=snapcart#work) · [Tour](https://deploy-preview-85--vairagakbari.netlify.app/?tour=engineering) · [Comparison](https://deploy-preview-85--vairagakbari.netlify.app/work/compare/) · [Lab](https://deploy-preview-85--vairagakbari.netlify.app/lab/)

The mobile campus gallery remains over the 2.5 s LCP budget. Desktop architecture moved back within the 0.1 CLS budget. Forced WebGL loss uncovered a separate fallback failure that passed retesting on #85. Physical phones and spoken output still need review.

## Evidence and scope

- [Medians with changes against #29](medians.md) and [individual runs on #83](runs.csv). The 78 primary samples cover 22 public HTML routes plus the SnapCart architecture deep link. Landing, Home, architecture, experience, life and **all three** demos each have three runs per profile. Other HTML routes have one per profile. The Netlify-only share sheet had its own browser test.
- [Supplementary runs](supplement.csv) separate the original #82 architecture problem and the #85 follow-up from the primary measurements. The 30 supplemental rows include two Jobs article retries and a Work retry on #83. The toolbar-blocked gallery rows are diagnostic only. [Paired bytes](bytes.csv) fill a gap in the [#29 CSV](../runs.csv), which has no byte counts.
- [Browser suite log](browser.txt), [journeys and WebGL recovery](journeys.txt), [axe results](axe.jsonl), [public links](external.txt) and screenshots below. All tests used Chrome on macOS with emulated sizes. No physical-device results are claimed.
- #82 at 57035dd contained #54 and the #53 tour changes. Comparing against #80 at 261a31a showed identical docs including the six tour screenshots, tour code and architecture renderer. #83 at 6938177 added the layout, metadata, audit and return-link fixes. #85 builds on the #84 correction about Rydex partner locations and changes context handling. Its test-only follow-up at 2df08b8 avoids repeatedly requesting GitHub per viewport.

## Regression review

| Finding | Evidence and disposition |
|---|---|
| Work text crossed the screen during startup | Each #82 desktop deep link measured 0.225 CLS. The Work column accounted for 0.209. Reserving its desktop position before WebGL starts reduced median CLS to 0.016 on both #83 and #85. |
| WebGL fallback failed after successful initialization | On #83 Chrome lost the context while the page retained its live class. The event property assignments did not fire. #85 registers both listeners with addEventListener. The architecture selector remained accessible through loss, the live state cleared and returned, and only one canvas remained. |
| Comparison metadata and release check | The comparison utility requested noindex but the checker expected a sitemap entry. It now verifies exclusion and noindex explicitly. The page gets its own canonical, WebPage metadata, social image and a home link whose accessible name includes VA. The false loading message with disabled scripting was removed. |
| Invalid tour return fragment | Unknown return sections now exit to the entrance. Both tours retain valid section returns across reload and Back. |
| Gallery exception from #29 | Normal mobile median LCP on /life/ was 2.759 s versus 2.787 s in #29. The target remains missed. Desktop measured 0.846 s. With only the review loader blocked on #85 the three mobile runs took 1.203, 0.901 and 1.123 s. This points to preview overhead but does not establish production performance. |
| Small layout movements | SnapCart notes moved when the interactive demo appeared (desktop median 0.082). The Rydex results list moved below its controls (mobile 0.065). Ask desktop FAQ shift was essentially unchanged at 0.045 though performance dropped one point. Keep these screens under observation. |
| Home and transfer | Mobile Home LCP rose 11 ms to 1.184 s, TBT rose 21.5 ms to 23.5 ms. The slowest of the three Home mobile samples was 2.376 s. Single paired transfer samples rose 2,464 B on mobile Home and 4,589 B on mobile landing. On #85 mobile Home measured 1.907 s median. The stage was the largest element twice and the heading once. Timing comparisons include runner and network variation. |

The three mobile demo medians for same-origin transfer excluding the toolbar were 22,759 B for SnapCart, 22,661 B for Rydex and 22,488 B for Graph. SnapCart also had the highest desktop median of the three at 22,724 B. The résumé desktop score fell one point with paint around 0.7 s, zero blocking and zero CLS.

The Jobs article lost three mobile performance points in the first sweep. The lead paragraph painted at 2.172 s with zero blocking or shift. Two additional mobile navigations scored 100 at 1.407 and 1.070 s. The desktop writing index and article each lost one point with LCP under 0.66 s and no blocking or shift. On desktop Work, two Netlify toolbar assets returned 502. The page had no failed first-party resources. A separate clean retry measured 0.741 s LCP and zero shift. Original samples remain in the primary table.

## Visitor paths and accessibility

The 20 existing browser suites passed on #83. Both tours ran end to end. On #85 the focused rehearsal at 320, 390, 768 and 1440 px used emulated taps on the smaller layouts and Enter at desktop width.

1. Open the recruiter résumé step, visit the résumé, read the linked PDF signature, verify the email destination, go back and advance to the same contact address. No email was sent.
2. Follow the engineering failure link to Rydex. At 10 km only one scooter qualifies. At 15 km two qualify and C stays offline. Back restores 10 km, then returns to the tour. The next step links to the [pinned two-query source](https://github.com/VairagPatel/Rydex/blob/1f9264e22ee3a4c7d46549d3f72783e62451935a/rydex/src/app/api/vehicles/near-by/route.ts#L17-L46). Exit returns to the entrance.
3. Verify the changing atomic status text and a polite status in Chrome’s accessibility tree. Escape returns focus from the architecture selector to its launcher. Reopen and force loss and restoration using WEBGL_lose_context. Separately exercise missing WebGL at startup, reduced motion, keyboard navigation, palette and gallery focus return, drag, invalid queries, swapped pairs, history, clipboard denial and JavaScript-disabled paths.

The [fallback log](fallback.txt) records scripting enabled, path, HTTP status, document width, visible text length and canvas count. All 25 paths loaded at 320 px with and without scripting on #85. The no-script tour URLs show the entrance, comparison links back to Projects and architecture falls back to Work. The sweep blocked the toolbar and saw no cross-origin requests.

The 1440 px motion-enabled recovery sequence shows the same diagram before and after a forced context loss. The ordered flow remains usable in between.

| [Active](active.jpg) | [Context lost](lost.jpg) | [Restored](restored.jpg) |
|---|---|---|
| ![Active](active.jpg) | ![Static flow](lost.jpg) | ![Restored](restored.jpg) |

Axe 4.14.1 checked WCAG A and AA tags through 2.2 at 390 and 1440 px on all routes plus six interactive states. All 56 scans returned zero violations. Some contrast checks were inconclusive on every screen, as were ARIA attribute checks on system design and the nearby-search article. Review gradients and these controls manually. Chrome accessibility-tree inspection cannot verify speech, timing or reading order on VoiceOver or TalkBack. Verify both journeys, touch and recovery on iOS Safari and Android Chrome.

## Scenes and delivery

[320 px](scenes-320.jpg) · [390 px](scenes-390.jpg) · [768 px](scenes-768.jpg) · [1440 px](scenes-1440.jpg) · [#29 mobile](../Phase2-390.jpg) · [#29 desktop](../Phase2-1440.jpg)

All eight scenes retain the knot, portrait, stacked layers, landscape, skills network, parcel diagram, pink sculpture and ringed planet in order. Work adds lab and architecture links. The mobile counter advanced 01 through 08 with the lower-right drag hint, no page overflow, badge or pause control. The Netlify review strip appears in some captures. One renderer is allocated in scene.js. Architecture reuses the Work landscape. The 113-frame probes at 390 and 1440 px each measured 17 ms median and p95 with no interval above 100 ms, matching #29. These measure callback cadence under software WebGL.

![Mobile scenes](scenes-390.jpg)
![Desktop scenes](scenes-1440.jpg)

The offline production-context build passed 32 Node tests and the artifact check across 97 files, 22 HTML pages and 18 sitemap entries. The error page, comparison tool and two topic filters stay out. Local destinations and fragments, canonical URLs, preview exclusions, private paths and common key patterns were checked. This is a limited scan. GitGuardian also passed. Netlify passed all 12 legacy redirects and the missing-page 404. All 21 cards decoded at 1200 × 630 with metadata and preview noindex checks. Of 51 external destinations, 47 were unique after removing fragments. 46 returned 200. LinkedIn returned 999 and needs a manual open. GitHub later returned 429 during repeated identical evidence requests, so the browser suite now verifies the exact pinned URL independently of network availability.

Normal preview traces included app.netlify.com, cdn.segment.com and sessions.bugsnag.com. These are review-toolbar requests. Blocking the Netlify loader removed cross-origin requests in the journey runs. No unexpected site analytics were identified. A production-domain check is separate.

## Reproduction and limits

Use the [#29 environment](../README.md#reproduction) with Lighthouse 13.9.1, Chrome 159, Playwright Core 1.66.1 and axe-core 4.14.1. Run from repository root. Keep the historical CSV intact. Export CHROME_PATH and put lighthouse on PATH. The production-context build below only writes local files.

```sh
GALLERY_OFFLINE=1 NETLIFY=true CONTEXT=production node scripts/publish.cjs
GALLERY_OFFLINE=1 node --test *.test.cjs
node scripts/release-check.cjs --external
export PORTFOLIO_URL=https://deploy-preview-83--vairagakbari.netlify.app/
out=$(mktemp -d)
bash scripts/audit.sh "$out"
node scripts/audit-report.cjs "$out"
node docs/qa/phase3/axe.cjs
node docs/qa/phase3/bytes.cjs
export PORTFOLIO_URL=https://deploy-preview-85--vairagakbari.netlify.app/
node journeys.browser.cjs
node docs/qa/phase3/check85.cjs
```

The gate intentionally exits nonzero for a missed budget. Each Lighthouse sample used a new Chrome process with default simulated mobile or desktop preset. Browser suites and supplemental tests overlapped some samples. One mobile architecture navigation returned 404 as #83 became available. It was replaced with a successful run after deployment. The first #82 probe briefly overlapped a duplicate launch. No failed navigation contributes to medians. Same-origin transfer comparisons used fresh contexts on the old and new previews with the toolbar blocked, reduced motion and one sample 1.3 s after load per size. These are separate from Lighthouse total bytes.

Review the gallery on the live domain independently of preview tooling. Before any rollback, identify the actual previous published production deploy in Netlify and verify its commit. A preview with noindex headers is unsuitable as a production restore point.
