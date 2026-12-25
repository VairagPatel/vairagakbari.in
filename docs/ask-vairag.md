# Ask Vairag

The ten FAQ entries in portfolio/ask/index.html are the entire answer bank.
Only the paragraphs and links inside these entries can become answers.
Add a topic only after reviewing its public evidence and matching its ID in
portfolio/ask/match.js. Do not import the work tracker, a raw résumé, private
repositories, personal contact details or arbitrary repository text.

## Approved public sources

- /home/#about and /home/#skills for role and skills
- /experience/ for published employment, education and leadership facts,
  specifically #inventory, #routing and #rollout for implementation details
- /system-design.html#walkthrough for illustrative routing scenarios
- /work/ for reviewed public project summaries
- /work/snapcart/, /work/rydex/ and /work/graph/ and their public VairagPatel
  repositories snapcart, Rydex and context-graph-system

## Privacy and limits

No provider is configured. A disposable local worker receives up to 240
characters and returns a topic ID. The site sends no question text to a server,
URL, analytics or persistent storage. Only timestamps for the current page's
20 searches per minute are retained in memory. Clear and page exit remove the
current question and answer. Hosting logs may record static asset requests.
After four seconds the worker is terminated. Cancel, retry and the static FAQ
also work without any account. This client limit protects the interface only.

Any future paid integration needs approval before enablement, a server-side
endpoint, server-only credentials, enforced rate and spend caps and a revised
retention notice. The static site currently incurs no model usage.

Run ask.browser.cjs with playwright-core, CHROME_PATH and PORTFOLIO_URL
pointing to the published site root with its trailing slash.
