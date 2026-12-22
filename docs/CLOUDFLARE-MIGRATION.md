# Phase 15A.1 — Cloudflare static hosting review
**Status:** review-only deployment preparation. Not authorized for live orders.

## Owner setup (after review/merge)
1. Sign in to https://dash.cloudflare.com/ and confirm Workers Free. Do not enter payment details, enable a trial, or add paid services.
2. Open Workers & Pages → Create application → connect GitHub → select only Vishwakarma-Enterprises (customer repo). Do not grant access to the admin repository.
3. Use the Worker name `vishwakarma-enterprises`, branch `main`, repository root, build command `node scripts/build-cloudflare-preview.mjs`, deploy command `npx wrangler deploy`. The checked-in wrangler.jsonc points to the isolated output. If Cloudflare asks for paid services, stop.
4. Copy the exact generated HTTPS workers.dev URL and share it with the developer. Do not advertise it yet. Deployment is expected to display the review banner and block live checkout.

No Worker script is required. Static assets use Cloudflare's free static asset delivery; account limits and terms still apply. The build checks file count and individual size, copies allowed web assets only, sets noindex, and disables store actions in the generated copy. It preserves explicit .html paths (root redirects to index.html). The build output is ignored by Git. No live Google/Netlify settings or OneSignal app are changed. Normal call/WhatsApp enquiry links remain visible; do not use them for testing.

## Cutover dependency checklist (separate reviewed changes)
- Public: register-config.js, tracking-config.js, customer-complaint.js, pwa.js, notifications.js: exact approved origin/path rules and preview denial. Preserve production endpoints; do not switch the TEST environment to production.
- Admin/API: verify public-complaints CORS and exact site rules, tracking/quote/anti-abuse bridge site-context checks, production Apps Script deployment settings and site verification. Update only the actual necessary allowlists after confirming exact host. Never commit secrets or private IDs. No product editor changes.
- PWA: new origin is a new app identity; confirm install, icon, cache/update, offline behavior; no transfer of local cart or storage is guaranteed.
- OneSignal: configure new web origin and worker scope for a free app, test explicit opt-in and opt-out on owner phone, no broad sends. Existing subscriptions are origin-bound. Do not delete the previous app or change its configuration without separate approval.
- SEO: replace canonical, Open Graph, schema URL, sitemap and robots directives only at cutover; submit the new sitemap. Keep preview noindex.
- GitHub/Cloudflare: after new production verification, replace old customer site with a migration notice and stop use of GitHub Pages for commercial order flows. Coordinate prior app/service-worker updates and publish new link.
- Before cutover: confirm private register/Apps Script backups, production and TEST isolation, real rates and controls unchanged; use fictional orders in TEST only. Verify exact production site linkage with read-only checks and owner-authorized live validation; never submit fictional production orders.

## Verification
Run `node tests/phase15a-preview.mjs` plus current public regression suites. Local fixture tests exercise allowed exports, missing-file refusal, output-only settings, repeat build, and preview headers. Missing binary assets in a text-only checkout use fixture stand-ins (the actual build uses real assets or fails). Cloudflare routing/header behavior, complete Git checkout build, provider account terms/plan, exact new URL and mobile deployment still require review. The source files and actual production data remain untouched.

## Recovery
Do not merge later activation changes until tested. The preparation PR does not change existing runtime files. Revert the PR to remove preparation files if needed; disconnect/disable only the unused Cloudflare project separately after owner review. If a later cutover fails, roll back to the last verified deployment on the new host, pause affected ordering if needed, restore approved origin configuration from recorded backups, and keep order data untouched. Do not blindly roll back private sheets or restore commercial operation on GitHub Pages.

## References
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/workers/platform/limits/
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
