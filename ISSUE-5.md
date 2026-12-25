# Portfolio performance and accessibility

Local Chrome lab tests with Lighthouse 13.9.1 and simulated throttling. Homepage rows show the median performance run of three. Other pages were measured once. LCP measures the largest content paint and CLS measures layout movement. Targets are 2.5 seconds or less and 0.1 or less, respectively. Scores do not measure sustained animation speed, production network conditions or screen reader usability.

| Page | Profile | Performance | Accessibility | LCP | CLS | Blocking time |
| --- | --- | --- | --- | --- | --- | --- |
| landing | mobile | 100 | 100 | 0.8 s | 0 | 0 ms |
| landing | desktop | 100 | 100 | 0.2 s | 0 | 0 ms |
| home | mobile | 100 | 100 | 0.8 s | 0 | 4 ms |
| home | desktop | 100 | 100 | 0.2 s | 0 | 0 ms |
| experience | mobile | 100 | 100 | 1.1 s | 0 | 0 ms |
| experience | desktop | 100 | 100 | 0.3 s | 0 | 0 ms |
| work-snapcart | mobile | 100 | 100 | 0.8 s | 0 | 0 ms |
| work-snapcart | desktop | 100 | 100 | 0.2 s | 0 | 0 ms |
| work-rydex | mobile | 100 | 100 | 0.8 s | 0 | 0 ms |
| work-rydex | desktop | 100 | 100 | 0.2 s | 0 | 0 ms |
| work-graph | mobile | 100 | 100 | 0.8 s | 0 | 0 ms |
| work-graph | desktop | 100 | 100 | 0.2 s | 0 | 0 ms |

## Homepage stability

The table uses the middle performance score of three consecutive homepage runs per profile. Other pages were measured once. The mobile performance scores were 100, 100, 100. Blocking times were 4, 2, 9 ms. The desktop performance scores were 100, 100, 100. Blocking times were 0, 0, 0 ms.

## Interaction checks

Chrome and Playwright WebKit ran axe-core WCAG A and AA checks on all six pages at 1440 and 390 pixels. No violations were reported. Both engines also fit the 320-pixel viewport without horizontal overflow. Keyboard navigation reached all 15 homepage stops using Tab in Chrome and Option-Tab in WebKit. Reduced motion paused the 3D scenes. The Chrome regression suite checks motion controls, drag, section changes, skip navigation and WebGL fallback.

The audit found a logo label mismatch. The corrected name includes VA. The homepage now has a skip link, stronger focus outlines and roomier touch targets. The 3D renderer yields between setup tasks and uses a smaller mesh on narrow screens.

## Outstanding checks

Safari remote automation was disabled. Playwright WebKit coverage is a proxy. Physical phone, screen reader and production network checks remain unverified. Run the three scenes on iOS Safari and Android Chrome, including touch scrolling, orientation changes and reduced motion, before closing issue #5.
