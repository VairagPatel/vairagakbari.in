# Phase 2 preview audit

[Preview #45](https://deploy-preview-45--vairagakbari.netlify.app/) · [Eight scenes](https://deploy-preview-45--vairagakbari.netlify.app/home/) · [Social cards](https://deploy-preview-45--vairagakbari.netlify.app/share-preview.html)

This report covers issue #29. Production verification is deferred. GitHub records #43 as merged in 80f764c and #44 in bef64b3. Netlify reported errors for both production deploys. The last confirmed published revision was [c239644](https://github.com/VairagPatel/vairagakbari.in/commit/c2396446745b48cb242b2c7b319fc00260e990dd), [Netlify deploy 6b2ecdf](https://app.netlify.com/projects/vairagakbari/deploys/6b2ecdf573c25fba264d7c03).

## Changes tested

- The experience timeline now allocates its navigation column before JavaScript runs. Desktop CLS dropped from 0.169 to 0.000.
- The parcel walkthrough reserves room above its text transcript while initializing. Desktop CLS dropped from 0.109 to 0.000. With scripting disabled the expanded transcript remains available.
- VA links and the search launcher include their visible text in accessible names. The keyboard shortcut remains available through aria-keyshortcuts.
- The gallery prioritizes the graduation photo, requests a smaller preview on phones and sizes the secondary portrait for its actual display area. The original photo opens only on demand.
- Including the shared motion styles directly in each built page resolved a Chrome cross-document transition error during repeated project navigation.

## Coverage

The offline GitHub snapshot build passed all 15 Node tests. The production-context file inventory contained 70 files and 17 HTML routes. Fourteen canonical pages appear in the sitemap. Two topic filters and the error page stay out. The preview-only share sheet is excluded from production. The artifact check validates local destinations, fragments and canonical URLs, rejects private paths and checks common key patterns. It cannot establish absence of all sensitive information. GitGuardian checks supplement this inspection.

Netlify returned the expected destinations for all 12 redirect rules and HTTP 404 for a missing page. The contact shortcut goes to /home/#contact. All 16 social images decoded at 1200 × 630. Third-party blocking preserved the content and preview noindex headers. Of 39 external HTTPS links in the offline build, 38 returned HTTP 200 after redirects. LinkedIn returned 999 to the automated client and needs a manual check.

Chrome automation covered keyboard and focus order, touch gestures, reduced motion, WebGL failure, JavaScript-disabled paths, project filtering, search, résumé, contact copy and denial, gallery fallback, articles and the routing simulator. Screenshots and counter checks covered all eight scenes at 320, 390, 768 and 1440 CSS pixels. The drag hint is on the lower right of the interactive opening scene. No animation pause control or powered-by badge appeared. Netlify’s review toolbar is visible in some preview frames.

These are emulated viewports. Physical iOS Safari, Android Chrome, VoiceOver and TalkBack are still outstanding. Lighthouse checks labels and contrast automatically. It cannot verify a full screen-reader journey.

![Desktop scenes](Phase2-1440.jpg)
![Mobile scenes](Phase2-390.jpg)

## Reproduction

Use Node 22.19+ or 24+, Chrome, Lighthouse 13.9.1 on PATH and Playwright Core 1.66.1 available to Node. Run from the repository root. Use a fresh output directory for each audit.

```sh
npm ci
GALLERY_OFFLINE=1 node --test *.test.cjs
GALLERY_OFFLINE=1 NETLIFY=true CONTEXT=production node scripts/publish.cjs
node scripts/release-check.cjs
export PORTFOLIO_URL=https://deploy-preview-45--vairagakbari.netlify.app/
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for suite in *.browser.cjs; do node "$suite" || exit 1; done
node scripts/scroll-check.cjs
reports=$(mktemp -d)
bash scripts/audit.sh "$reports"
node scripts/audit-report.cjs "$reports"
```

## Release hold

Keep #45 in draft until approval next month. Before release, check the Netlify production queue, confirm the current published deploy and save its ID. Resolve the skipped production builds before merging. After approval, deploy the production build from main and compare its commit with GitHub. Verify the live domain, redirects, résumé PDF, contact section, sitemap, social cards, absence of preview noindex headers on canonical routes and custom 404. Repeat mobile and desktop measurements. If a regression requires rollback, restore the pre-release published production deploy through Netlify and verify its commit and live routes. Never promote a preview build with noindex headers.

## Performance evidence

Lighthouse 13.9.1 with simulated throttling on Netlify previews. The 50 measurements cover 17 public HTML routes in two profiles. Landing, home, experience and life each use three runs per profile. The table reports per-metric medians and the lowest accessibility score. Other routes use one run per profile. Unchanged routes were measured on #44 and both galleries were retested on #45. Each page used a fresh Chrome invocation. Network and CPU contention can vary between runs.

The 390 and 1440 px scroll probes visited all eight sections in order across 113 animation frames each. Both recorded a 17 ms median and 17 ms 95th percentile between animation callbacks with no interval above 100 ms. This samples callback cadence in headless Chrome and does not measure frame presentation on device hardware.

The projects gallery initially shifted by 0.162 on mobile while its filters loaded. Reserving filter geometry reduced this to zero. A desktop engineering topic run scored 99 with no blocking time or layout movement. Its 0.65 s LCP was within budget.

### Previous production comparison

The archived post-optimization production report recorded 100 performance and accessibility for both profiles on these seven routes. See also the [earlier local lab report](../../ISSUE-5.md). Loading times in seconds compare that historical production run with this preview. The preview includes Netlify review tooling. No new production measurements are implied.

| Route | Mobile previous → preview | Desktop previous → preview |
|---|---:|---:|
| Landing | 1.01 → 1.11 | 0.32 → 0.33 |
| 3D home | 1.00 → 1.17 | 0.43 → 0.57 |
| Experience | 1.12 → 1.16 | 0.64 → 0.56 |
| SnapCart | 1.06 → 1.31 | 0.22 → 0.61 |
| Rydex | 0.99 → 1.05 | 0.35 → 0.62 |
| Graph | 0.93 → 1.29 | 0.34 → 0.40 |
| System design | 0.94 → 1.31 | 0.33 → 0.63 |

### Remaining mobile gallery risk

The campus photo was the LCP element. The original preview selected a 290 KB JPEG. A 16 KB preloaded WebP improved mobile median LCP from 4.3 to 2.79 seconds and median performance from 84 to 96. The normal mobile preview still exceeds 2.5 seconds. Three separate diagnostic runs blocking only Netlify's review loader with `--blocked-url-patterns='*/.netlify/scripts/cdp*'` measured 1.2, 1.1 and 1.2 seconds. This suggests preview overhead contributes to the result. Recheck production before closing #29. The diagnostic runs are excluded from the main table.

### Full results

[Individual measurements](runs.csv) include the preview hostname and UTC time. The gate intentionally returns nonzero for the unresolved mobile gallery target. All median layout shifts are below 0.1.

| Route | Profile | Runs | Performance | Accessibility (min) | LCP (s) | CLS | TBT (ms) |
|---|---|---:|---:|---:|---:|---:|---:|
| /404.html | mobile | 1 | 100 | 100 | 1.13 | 0.000 | 0 |
| /404.html | desktop | 1 | 100 | 100 | 0.56 | 0.016 | 0 |
| /ask/ | mobile | 1 | 100 | 100 | 1.26 | 0.000 | 0 |
| /ask/ | desktop | 1 | 100 | 100 | 0.41 | 0.045 | 0 |
| /experience/ | mobile | 3 | 100 | 100 | 1.16 | 0.000 | 6 |
| /experience/ | desktop | 3 | 100 | 100 | 0.56 | 0.000 | 0 |
| /home/ | mobile | 3 | 100 | 100 | 1.17 | 0.000 | 2 |
| /home/ | desktop | 3 | 100 | 100 | 0.57 | 0.018 | 0 |
| / | mobile | 3 | 100 | 100 | 1.11 | 0.000 | 0 |
| / | desktop | 3 | 100 | 100 | 0.33 | 0.000 | 0 |
| /life/ | mobile | 3 | 96 | 100 | 2.79 | 0.000 | 0 |
| /life/ | desktop | 3 | 98 | 100 | 1.04 | 0.035 | 0 |
| /resume/ | mobile | 1 | 100 | 100 | 1.26 | 0.000 | 0 |
| /resume/ | desktop | 1 | 100 | 100 | 0.61 | 0.000 | 0 |
| /system-design.html | mobile | 1 | 100 | 100 | 1.31 | 0.000 | 0 |
| /system-design.html | desktop | 1 | 100 | 100 | 0.63 | 0.000 | 0 |
| /work/graph/ | mobile | 1 | 100 | 100 | 1.29 | 0.000 | 23 |
| /work/graph/ | desktop | 1 | 100 | 100 | 0.40 | 0.000 | 0 |
| /work/ | mobile | 1 | 100 | 100 | 1.36 | 0.000 | 0 |
| /work/ | desktop | 1 | 100 | 100 | 0.39 | 0.000 | 0 |
| /work/rydex/ | mobile | 1 | 100 | 100 | 1.05 | 0.000 | 0 |
| /work/rydex/ | desktop | 1 | 100 | 100 | 0.62 | 0.000 | 0 |
| /work/snapcart/ | mobile | 1 | 100 | 100 | 1.31 | 0.000 | 0 |
| /work/snapcart/ | desktop | 1 | 100 | 100 | 0.61 | 0.000 | 0 |
| /writing/ | mobile | 1 | 100 | 100 | 1.05 | 0.000 | 0 |
| /writing/ | desktop | 1 | 100 | 100 | 0.44 | 0.000 | 0 |
| /writing/jobs-to-be-done/ | mobile | 1 | 100 | 100 | 1.42 | 0.000 | 0 |
| /writing/jobs-to-be-done/ | desktop | 1 | 100 | 100 | 0.39 | 0.000 | 0 |
| /writing/rydex-nearby-search/ | mobile | 1 | 100 | 100 | 1.35 | 0.000 | 0 |
| /writing/rydex-nearby-search/ | desktop | 1 | 100 | 100 | 0.43 | 0.000 | 0 |
| /writing/topic/engineering/ | mobile | 1 | 100 | 100 | 1.37 | 0.000 | 4 |
| /writing/topic/engineering/ | desktop | 1 | 99 | 100 | 0.65 | 0.000 | 0 |
| /writing/topic/product/ | mobile | 1 | 100 | 100 | 1.34 | 0.000 | 8 |
| /writing/topic/product/ | desktop | 1 | 100 | 100 | 0.63 | 0.000 | 0 |
