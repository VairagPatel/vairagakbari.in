# Portfolio measurement plan

Status: disabled. No provider, client tracker, pixels, event storage or
analytics endpoint are configured. Hosting access logs are separate.

Before enabling any events, get approval for the provider, pricing and
privacy disclosures, including retention, deletion and consent. Verify the
provider can discard IP addresses and request identifiers. Respect tracking
blocks and do not change navigation, downloads or contact actions on failure.

| Proposed event | Trigger | Only permitted dimension |
| --- | --- | --- |
| project_visit | Open a public case study | Reviewed project slug |
| resume_download | Activate the PDF link | None |
| contact_click | Activate a public contact link | email, GitHub or LinkedIn |

These would count actions, not completed downloads or messages. Never record
questions, search or terminal input, clipboard data, contact details, message
content, raw URLs, query strings, fragments, referrers or user identifiers.
Do not measure previews. The event names above are documentation only.

## Release checks

Run npm ci and node scripts/publish.cjs to produce the production HTML.
Use CONTEXT=deploy-preview to render the noindex review version and its
/share-preview.html contact sheet. Only the production sitemap lists
canonical pages for discovery. Topic filters are noindex. Article metadata
comes from the approved publishing pipeline. Recheck image URLs after release.
