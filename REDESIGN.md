# Portfolio redesign

The existing Node builder and preview use dist/. Netlify publishes engineering-portfolio-v1/ in every context. The current build and validation pass but do not test that deployed tree. Keep the MIT license and leave both trees intact during review.

Run `python3 -m http.server 8080 --directory portfolio` and open http://localhost:8080/. Run `node --test portfolio.test.cjs` before each review.

## Visitor journey

/ is an invitation. A bold typographic poster and small geometric emblem lead to /home/. No splash timer, cookies or redirects. Visitors can bookmark /home/ or go directly to /home/#work. The home page is a scrolling gallery. Anchor navigation remains ordinary HTML. Keep the sculpture decorative and separate from the reading order.

## 1. Define the redesign and isolate the new site

Document the current publish mismatch and route map. Add a separate static preview and repeatable checks without changing production.

## 2. Build separate landing and home pages

Give / a single entrance composition with direct shortcuts and no timed gate. Make /home/ independently addressable with persistent navigation and distinct content.

## 3. Animate the 3D homepage

Build a layered perspective sculpture with continuous rotation and pointer response. Support touch scrolling, pause, reduced motion and a static fallback.

## 4. Personalize the portfolio and project stories

Confirm public name, role, bio, contact channel and project ownership. Write case studies covering constraints, contribution, evidence and links. Omit unsupported claims.

## 5. Verify accessibility and performance across devices

Check keyboard flow, contrast, 320px through desktop, Safari and Chrome on real devices. Record Lighthouse results, target LCP ≤2.5s and CLS ≤0.1 and tune animation on slower devices.

## 6. Prepare Netlify cutover and release

Replace legacy publish paths and redirects across all contexts. Update metadata, sitemap, social card and 404. Verify deep links and contact in a deploy preview, scan published files for old identity and record rollback before launch.

## Review and handoff

Use one commit per completed issue in sequence. Link the cumulative PR to main in VairagPatel/vairagakbari.in. Keep unfinished work open. Capture desktop and phone views, test Back and refresh on both routes, and check keyboard focus with motion paused and JavaScript disabled.

Collect two or three projects with permission to show visuals. For each, request a problem statement, personal responsibilities, implementation choices, one verified outcome and a public demo or repository. Replace draft slots with those stories. Use dedicated /work/<slug>/ pages for longer stories. Confirm the domain before adding canonical URLs. Remove any unused sections before publishing.

Before switching traffic, save the previous Netlify deploy ID. If routes or assets fail after cutover, republish that deploy and revert the configuration change.

## 3D preview checks

The homepage uses a local Three.js 0.188.0 bundle (MIT, license in portfolio/vendor). Bundle the named imports in scene.js and world.js as minified ESM with esbuild. The fixed canvas follows the three section offsets. The work landscape uses one instanced draw for 441 columns. Reduced motion selects a static composition per section. The static WebP is a render of the same mesh. The landing page uses only HTML, SVG and CSS.

With the preview server running, install playwright-core in a temporary directory. Set NODE_PATH to that directory's node_modules and CHROME_PATH to a Chrome executable. Run `node portfolio.browser.cjs` to exercise animation, reduced motion, pause, drag, navigation, viewport widths and the WebGL fallback.

## Issue #6 release

Netlify serves portfolio/ for the preview and main. The previous production source is 2b709f866d975ac944d6cf8d73a781a6cc809106. If a release check fails, republish the prior successful production deploy for that commit in Netlify, then revert the release on main via a reviewed PR. Confirm the old homepage, projects.html and system-design.html before resuming changes.
