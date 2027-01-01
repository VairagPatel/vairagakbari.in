# Entrances, reveals and button feedback · #67

## Motion language

| Token | Value | Used for |
|---|---|---|
| `--feedback` | 150 ms | Hover and press |
| `--panel` | 220 ms | Command palette, collapsed home menu, disclosures, dialogs, architecture panel |
| `--enter` | 560 ms | Hero lines and scroll reveals |
| `--stagger` | 70 ms | Delay between hero lines, and between items revealed together |
| `--settle` | `cubic-bezier(.22,.7,.3,1)` | All of the above |

- **Hero lines** (`portfolio/motion.css`): the first four text lines beside each `h1` rise 18 px. They start at 20% opacity, so text is on screen from the first paint. CSS only.
- **Scroll reveals** (`portfolio/motion.js`): case-study steps and evidence, project cards, timeline entries, lab and diagram sections rise once on entry. Nothing is hidden beforehand, so content stays visible if the script fails.
- **Primary actions** (`.pill`): a soft glow, a light that travels once around the border on load, hover and focus, and a press to 97%.
- **Skipped** for reduced motion. Entrances and reveals are also skipped for anchors, query strings, Back and Forward, background tabs and after Tab or an in-page link.
- **No loops.** Every animation runs once. The 3D scene keeps the only frame loop, and nothing here needed to hook into it.
- **3D home:** hero lines only. Its sections already move with the scene, and the button border is left out (see Speed).

## Recordings

The same visit each time: entrance, button hover (desktop), a case study scrolled from top to bottom, Back and Forward.

| | Normal | Reduced motion |
|---|---|---|
| Desktop, 1440 px | [recording](desktop.mp4) | [recording](desktop-reduced.mp4) |
| Phone, 390 px | [recording](phone.mp4) | [recording](phone-reduced.mp4) |

Hero entrance paused at five points, light above dark.

![Desktop entrance](entrance-desktop.jpg)
![Phone entrance](entrance-phone.jpg)

## Checks

- `motion.browser.cjs` on all 18 sitemap routes: nothing loops and no text stays faded. With reduced motion nothing animates. With scripts off all content shows. Also covers one-time reveals, deep links, keyboard, rapid Back and Forward, and the pressed state.
- 32 Node tests, the release check and 22 browser suites pass. `metadata.browser.cjs` needs Netlify redirects and was not run locally.
- Added compressed weight over #66: about 1.2 KB of JavaScript (ceiling 8 KB) and 1 KB of CSS.

## Frame timing

[Output](frames.csv): four pages, desktop and phone (4× CPU slowdown), while entering and scrolling. `main` and this branch both hold a 16.7 ms median and at most 16.8 ms. Once idle, neither requests any frames or has a running animation.

## Speed against `main`

Local server, Lighthouse 13.9.1, medians of three cold runs ([all runs](lighthouse.csv)). Compare the two columns only. Accessibility is 100 in every run.

| Page | Profile | LCP `main` → branch (ms) | CLS `main` → branch | TBT `main` → branch (ms) |
|---|---|---:|---:|---:|
| `/` | mobile | 901 → 1230 | 0.002 → 0 | 0 → 0 |
| `/work/` | mobile | 1052 → 1410 | 0 → 0 | 0 → 7 |
| `/lab/rydex/` | mobile | 1052 → 1053 | 0.065 → 0.058 | 0 → 0 |
| `/home/` | mobile | 812 → 903 | 0.008 → 0.008 | 7 → 1 |
| `/home/#contact` | mobile | 813 → 904 | 0.008 → 0.008 | 8 → 3 |
| `/` | desktop | 241 → 283 | 0 → 0 | 0 → 0 |

The LCP difference on the landing page and projects matches what #66 already added with its heading font.

- **Home blocking time:** the first build put the button border on the 3D home too and raised its mobile TBT from a median of about 14 ms (theme branch) to about 60 ms, with runs up to 192 ms against the 100 ms gate. Removing the border there brought 15 runs to a median of 10 ms and a maximum of 37 ms.
- **Contact LCP outlier:** `/home/#contact` on mobile sometimes reports about 5.3 s. In ten extra runs each it happened four times on `main` and once on this branch, so it predates this change. Worth a look before release.

## Limitations

- Chrome on macOS with emulated sizes. No physical phone, Safari or Firefox.
- Recordings are headless screencasts replayed at their original times. They show the choreography, not device smoothness. Frame timing measures callback cadence.
- Pages opened with any query string, including campaign links, skip entrances and reveals.
- Panels animate when they open, not when they close.

## Reproduce

Needs playwright-core, axe-core, Lighthouse 13.9.1 and `CHROME_PATH`. Serve this branch's `site-output/` on port 8080 and a build of `main` on 8081.

```sh
GALLERY_OFFLINE=1 node scripts/publish.cjs
PORTFOLIO_URL=http://127.0.0.1:8080/ node motion.browser.cjs
node docs/qa/phase4/motion/capture.cjs
node docs/qa/phase4/motion/lighthouse.cjs
```
