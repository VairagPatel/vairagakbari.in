# Writing workflow

Keep all source files in content/writing, outside the published portfolio.
Copy rydex.json and rydex.html to a new pair with matching filenames.
Set status to "draft" before editing. Use a unique lowercase hyphenated slug,
a title, a short summary, a single alphabetic topic and an ISO date (YYYY-MM-DD).
Use the edition date for revised articles. The date does not schedule publication.
The related object maps readable labels to reviewed project or source URLs.

Use trusted, reviewed HTML only. Begin each section with
`<section id="short-id"><h2>Heading</h2>` and use unique IDs. Escape code
inside pre and code tags and give diagrams a text equivalent. Never include
private employer content. Verify technical claims against public sources.

After editorial review set status to "approved" on a preview branch.
Run node scripts/publish.cjs and serve site-output for a local preview.
Run node --test writing.test.cjs portfolio.test.cjs gallery.test.cjs.
Use writing.browser.cjs with playwright-core, CHROME_PATH and PORTFOLIO_URL
to check the preview. Verify dates, links, navigation and mobile layout before
requesting approval to merge. Only approved entries generate pages, topic
links, RSS and sitemap entries. Set status back to draft to remove an entry
on the next full build. Do not hand-edit site-output/writing.

The product article adapts the previously published article in
content/articles/job-to-be-done. Its displayed date is the revised edition date.
