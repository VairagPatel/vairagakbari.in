# Phase 4 direction and Phase 3 baseline · #65

**Status: mockups approved by the owner on 31 December 2026.** #65 itself changes no shared styles or site files. Theme work is in [themes](themes/README.md). Motion is in [motion](motion/README.md). The footer is in [footer](footer/README.md) and its motion in [footer-motion](footer-motion/README.md).

Started before #57 at the owner's request. Production still serves c239644, so the baseline comes from the [preview of #85](https://deploy-preview-85--vairagakbari.netlify.app/), which has the same tree as `main` at 200127f.

## Direction

Heavy sans headlines, one italic serif phrase per heading, pill buttons with a soft glow and a pixel-art Bengaluru horizon. [Super30](https://super30.100xdevs.com/) informed the type contrast and button treatment. The artwork and layout here are new, and the headline copy is a proposal.

- **Type:** Inter 800 for headings (one self-hosted Latin subset). System serif italic for accents (Iowan Old Style, Palatino, Georgia), so it costs no bytes but varies by device. Body text stays a system sans.
- **City:** a metro line over the skyline, plus a delivery scooter (SnapCart), a car under a pickup radius (Rydex) and an order graph billboard (Graph Explorer). These are the three interactions for #71.

| Token | Light | Dark |
|---|---|---|
| Background | `#f7f4ec` | `#07080f` |
| Surface | `#fffdf8` | `#11131f` |
| Text | `#14131a` | `#f4f3ee` |
| Secondary text | `#55535f` | `#b6bad0` |
| Blue accent | `#2945d8` | `#8aa2ff` |
| Mint | `#08705c` | `#75f5d8` |
| Warm | `#a4500c` | `#ffb45e` |

Calculated contrast on background and surface is at least 5.1:1 in light and 7.6:1 in dark for these text colours. Button labels are 7.1:1 and 8.1:1. Gradients and artwork still need checking in #66.

### Mockups

![Wide header](mockups/header.jpg)
![Hero](mockups/hero.jpg)
![3D scene](mockups/scene.jpg)
![City horizon](mockups/city.jpg)
![Compact header, phone](mockups/phones.jpg)

The 3D scene board reuses the static knot image. Its light version is a colour filter that stands in for new materials (#73).

## Baseline

### Lighthouse 13.9.1, medians of three cold runs

| Page | Profile | Performance | Accessibility (min) | LCP (ms) | CLS | TBT (ms) |
|---|---|---:|---:|---:|---:|---:|
| `/` | mobile | 100 | 100 | 971 | 0.002 | 11 |
| `/` | desktop | 100 | 100 | 469 | 0.000 | 0 |
| `/work/` | mobile | 100 | 100 | 1429 | 0.000 | 17 |
| `/work/` | desktop | 99 | 100 | 642 | 0.000 | 0 |
| `/lab/rydex/` | mobile | 99 | 100 | 1348 | 0.065 | 2 |
| `/lab/rydex/` | desktop | 99 | 100 | 640 | 0.023 | 0 |
| `/home/#contact` | mobile | 99 | 100 | 1970 | 0.000 | 6 |
| `/home/#contact` | desktop | 100 | 100 | 451 | 0.016 | 0 |

[All 24 runs](runs.csv). These include the Netlify preview toolbar, which is most of Lighthouse's byte total on the light pages.

### Site transfer and proposed budgets

Same-origin transfer at 390 px with the toolbar blocked ([detail by type](sizes.csv)). 1440 px is within 0.2 KB.

| Page | Baseline | Proposed ceiling |
|---|---:|---:|
| `/` | 17.7 KB | 110 KB |
| `/work/` | 20.2 KB | 115 KB |
| `/lab/rydex/` | 23.4 KB | 120 KB |
| `/home/#contact` | 329 KB | 420 KB |

| Addition (compressed) | Ceiling |
|---|---:|
| Heading font subset | 45 KB |
| Theme and component CSS | 12 KB |
| Header and motion JavaScript | 8 KB |
| Footer city, loaded near the bottom of the page | 25 KB |

Ceilings are estimates to hold each later step to, not measurements. Timing gates: mobile LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 100 ms, accessibility 100 and scroll p95 ≤ 20 ms.

### Scroll probe

Headless Chrome visited all eight scenes at 390 and 1440 px: 17 ms median, 17 ms p95, no interval over 100 ms ([output](scroll.txt)). It measures callback cadence, not frames on a real device.

### Screenshots

| | 390 px | 1440 px |
|---|---|---|
| Landing | [view](landing-390.jpg) | [view](landing-1440.jpg) |
| Work | [view](work-390.jpg) | [view](work-1440.jpg) |
| Lab (Rydex) | [view](lab-rydex-390.jpg) | [view](lab-rydex-1440.jpg) |
| Contact | [view](contact-390.jpg) | [view](contact-1440.jpg) |

## Routes

[Route, anchor, redirect and state matrix](routes.md) with a redesign step for each template.

## Decisions for review

1. Approve or change the palette, type pairing, headline and city art.
2. `/home/` has eight section links and two tour links in its header today. The mockup pill shows five site links. Decide before #68 whether scene links move into a section menu.

## Limitations

- Mockups are static layouts, not working components. Motion, focus states and the contraction animation come later.
- Screenshots and timings are from Chrome on macOS with emulated sizes. No physical phone was used.
- Recheck routes and baseline after #57.

## Reproduce

Needs playwright-core 1.66.1, Lighthouse 13.9.1, Chrome and `CHROME_PATH`.

```sh
npm ci
node docs/qa/phase4/baseline.cjs
PORTFOLIO_URL=https://deploy-preview-85--vairagakbari.netlify.app/ node scripts/scroll-check.cjs
node docs/qa/phase4/mockups/render.cjs
```
