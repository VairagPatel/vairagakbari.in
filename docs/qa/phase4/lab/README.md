# Engineering Lab and system design · #75

`/lab/`, its three experiments and `/system-design.html` on the new shell. Built on `design/phase4-shell`, so it includes the phone header (#69) and footer (#70).

## What changed

- Headings use the display face with one italic serif phrase. Buttons and selects are pills; the main action on each screen has a still glow.
- Accent marks actions, mint a good state and warm a problem.
- Each experiment has a short heading row with a link back to the Lab, so the simulation fits one desktop screen.
- The Rydex map lets a vertical swipe scroll the page. A tap still places the pickup and dragging the pin still moves it.
- Controls that a script reveals now hold their space while it loads, so nothing below them jumps.

## States without relying on colour

| State | Words | Shape |
|---|---|---|
| Rydex partner matches | "Match" | Ticked disc, filled dot in the list |
| Rydex partner outside | "Outside" | Square, dashed reading box |
| Rydex partner offline | "Offline" | Struck, dashed disc |
| Rydex distance from the cutoff | "inside", "on the edge", "outside" | Solid or dashed reading box |
| SnapCart connected | "Tracking connected" | Solid dot, solid borders |
| SnapCart disconnected | "Tracking offline", "Stale" | Struck dashed ring, dashed borders |
| Graph record in the trace | "✓ In trace" | Solid link |
| Graph record outside the trace | "Not in trace" | Dashed link |
| Graph record missing | "Missing", "✕ No record" | Dashed box |
| Graph amounts disagree | "≠ Differs" | Double border |
| Graph verdict | Its sentence | ✓ solid circle, ? dashed circle, ≠ double square |
| Walkthrough Shopify sync | "Synced", "Pending", "Failed" | ✓, …, ✕ |

## Motion

`portfolio/lab/sim.js` sets `<html data-sim>` while a simulation that has been used, or opened from a preset address, is on screen. On screen means at least half of it, or half the window when it is taller. Entrances and scroll reveals stop, and the footer city holds its still frame. The footer's Replay button releases it.

The footer animation in #71 is not in this branch. In a trial merge with it, the courier, car and office lights stayed still under `data-sim` and moved again without it.

Feedback that shows a state change stays: the courier moving, the radius resizing and the short line traces. Each runs once or twice and stops.

## Static descriptions

Each map has a visible sentence describing it. The architecture, processing flow and class diagrams now have a text version beside the sequence one. Without scripts, SnapCart and the graph show their written examples.

## Captures

Light is on the left or top, dark on the right or bottom.

| Page | 1440 × 900, first screen |
|---|---|
| Lab | [view](lab-1440.jpg) |
| Rydex | [view](rydex-1440.jpg) |
| SnapCart | [view](snapcart-1440.jpg) |
| Graph | [view](graph-1440.jpg) |
| System design | [view](system-design-1440.jpg) |

- [All five at 390 × 844](phones.jpg)
- [10 km boundary: outside, on the edge, inside](rydex-boundary.jpg)
- [Delivery connected and disconnected](snapcart-disconnect.jpg)
- [Complete chain, missing invoice, disagreeing totals](graph-evidence.jpg)

## Checks

- `node --test *.test.cjs`: 34 pass.
- Release check on a production build: pass (113 files, 22 HTML pages, 18 sitemap entries, 51 external destinations).
- All 26 existing browser suites pass.
- `simulation.browser.cjs`, new:
  - the 10 km boundary, delivery disconnect and missing-document cases in both themes at 1440 and 390 px, with reload and reset;
  - Tab reaches every control in each simulation, with a visible focus ring;
  - controls, diagram, explanation and reset fit below the header at 1440 × 900, 1280 × 800 and 1280 × 720;
  - a swipe on the Rydex map scrolls and a pin drag does not;
  - no horizontal overflow at 320 or 390 px;
  - layout shift under 0.05 on all five pages when scripts arrive late;
  - motion suspension, descriptions without scripts, source links and axe.
- The one axe finding left out of that suite is the compact header's logo sitting outside a landmark. It comes from #69 and shows on untouched pages such as `/work/`.

## Speed

Medians of three cold Lighthouse 13.9.1 runs, shared base → this branch. [All 60 runs](lighthouse.csv).

| Page | Profile | LCP (ms) | CLS | TBT (ms) | Accessibility (min) |
|---|---|---:|---:|---:|---:|
| `/lab/` | mobile | 1201 → 1201 | 0.000 → 0.000 | 0 → 16 | 100 |
| `/lab/` | desktop | 321 → 323 | 0.000 → 0.000 | 0 → 0 | 100 |
| `/lab/rydex/` | mobile | 1202 → 1202 | 0.054 → 0.000 | 0 → 0 | 100 |
| `/lab/rydex/` | desktop | 323 → 322 | 0.022 → 0.000 | 0 → 0 | 100 |
| `/lab/snapcart/` | mobile | 1202 → 1202 | 0.195 → 0.000 | 0 → 15 | 100 |
| `/lab/snapcart/` | desktop | 322 → 322 | 0.082 → 0.000 | 0 → 0 | 100 |
| `/lab/graph/` | mobile | 1202 → 1202 | 0.000 → 0.000 | 0 → 18 | 100 |
| `/lab/graph/` | desktop | 322 → 321 | 0.000 → 0.005 | 0 → 0 | 100 |
| `/system-design.html` | mobile | 1202 → 1201 | 0.000 → 0.000 | 0 → 3 | 100 |
| `/system-design.html` | desktop | 346 → 321 | 0.000 → 0.000 | 0 → 0 | 100 |

The gates are mobile LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 100 ms and accessibility 100. The worst of the 30 runs on this branch: LCP 1877 ms, CLS 0.005, TBT 24 ms.

Compressed same-origin transfer at load, 390 px, gzipped locally ([data](transfer.csv)). The ceiling is 120 KB.

| Page | Base | This branch |
|---|---:|---:|
| `/lab/` | 53.9 KB | 59.7 KB |
| `/lab/rydex/` | 56.4 KB | 59.1 KB |
| `/lab/snapcart/` | 57.0 KB | 59.0 KB |
| `/lab/graph/` | 56.9 KB | 59.0 KB |
| `/system-design.html` | 52.5 KB | 54.0 KB |

## Limitations

- Chrome with emulated sizes only. No physical phone, Safari, Firefox or screen reader.
- On a phone the whole simulation is taller than one screen. At 390 × 844 each diagram or main button still fits on one screen with its result. At 320 × 568 the Lab and Rydex maps and the graph's button and answer do not.
- If a script fails to load, the space held for its controls stays blank. The written examples and static results stay readable.
- With #71 merged, `/lab/` at 1440 × 900 still shows most of its demo at the foot of the page, so the footer there stays still after the demo is used, until Replay is pressed.

## Reproduce

Needs playwright-core, axe-core, Chrome, `CHROME_PATH` and a server that applies `_redirects`.

```sh
GALLERY_OFFLINE=1 CONTEXT=deploy-preview node scripts/publish.cjs
PORTFOLIO_URL=http://127.0.0.1:8092/ node simulation.browser.cjs
PORTFOLIO_URL=http://127.0.0.1:8092/ node docs/qa/phase4/lab/capture.cjs
# Also needs lighthouse 13.9.1 on PATH and a build of the shared base on another port.
BASE_URL=http://127.0.0.1:8091/ PORTFOLIO_URL=http://127.0.0.1:8092/ node docs/qa/phase4/lab/lighthouse.cjs
```
