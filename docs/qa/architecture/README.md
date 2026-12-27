# Work architecture review · #52

[Open the Netlify preview](https://deploy-preview-63--vairagakbari.netlify.app/home/?architecture=snapcart#work)

| Chrome viewport | Work | Architecture |
|---|---|---|
|1440 × 900|![Work sculpture](desktop-before.jpg)|![SnapCart architecture](desktop-after.jpg)|
|390 × 844|![Mobile Work](mobile-before.jpg)|![Ordered flow](mobile-after.jpg)|

## Measurements

Headless Chrome, software WebGL, build 65b1c31. One fresh navigation per size per deployment to /home/#work. Same-origin navigation and resource transferSize including headers, excluding Netlify tooling, sampled 1.3 seconds after load, before interaction. Includes intervening phase changes. Transfer sizes vary by run.

| Width | #29 preview 44 | Preview 63 | Difference |
|---|---:|---:|---:|
|1440|326435 B|327543 B|+1108 B|
|390|326523 B|327751 B|+1228 B|

scripts/scroll-check.cjs reported all eight sections, 17 ms median, 17 ms p95 and zero intervals above 100 ms on both viewports, matching the recorded #29 baseline. These are scroll diagnostics, not physical device or GPU benchmarks.

## Interaction checks

- Open Work, select Explore architecture, switch between projects and select a step. Check the experiment link matches each selection. Compare the numbered steps to the pinned code. Each path illustrates one code flow and omits infrastructure. The SnapCart lab separately models delivery.
- Desktop Chrome retained one canvas after ten cycles. The mode uses the existing render tick and never schedules its own frame. Escape returned focus to Explore architecture. Scrolling to Home dismissed the deep-linked Graph panel.
- At 390 px, with reduced motion, and with canvas contexts disabled, Chrome displayed the ordered HTML flow without the projected controls. The section counter remained 04.
