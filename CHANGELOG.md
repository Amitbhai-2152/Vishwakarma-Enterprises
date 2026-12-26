# Change log — Vishwakarma Enterprises (Public website)

This log records reviewed developer changes, their verification and recovery notes. New entries go at the top. Git commit history remains the authoritative record of exact file changes, timestamps and data-publishing commits. See [AGENTS.md](AGENTS.md) for the required process.

## Unreleased — 2026-12-26 — Phase 19C.3: TEST full Google Maps link
- Owner reported a connection timeout on the Google Maps short-link domain. Replace the visible homepage map URL with a standard full Google Maps search URL targeting Vishwakarma Enterprises, Kajpa, Rafiganj, Aurangabad, Bihar 824122, India. No API key, paid service, or short-link redirect required; separate-tab isolation retained.
- The exact listing/place ID could not be independently resolved; owner must verify that Maps selects the correct business and that the full domain is reachable. Local homepage link, motion and TEST release isolation regressions pass. TEST release 2026.12.26-test-19c.3. Rollback: revert this commit on the review branch only; production and business-profile settings unchanged.

## Unreleased — 2026-12-26 — Phase 19C.2: TEST direct business map link
- Replace the visible homepage landmark-search map link with the owner's exact Google Maps share URL for Vishwakarma Enterprises, Kajpa. Open in a separate tab with opener/referrer isolation; leave address wording and other homepage functions unchanged.
- Local homepage link and TEST isolation regressions pass. Exact share URL supplied by owner; external short-link redirect could not be independently resolved in search tooling, so owner should confirm the shop listing on their device. TEST release 2026.12.26-test-19c.2. Rollback: revert this commit on review branch; no production or business-profile settings changed.

## Unreleased — 2026-12-26 — Phase 19C: TEST visual polish and curated category photos
- Visually compare 20 existing catalogue photographs and prioritize recognizable current products: UPVC pipes (P020), overhead water tank (P087), submersible pumps (P177), wash basin (P170) and bib cock (P114). Use only active current category records; validate image URL, skip unavailable records, deduplicate and try at most four alternatives if missing/broken. No catalogue data or product editor changes.
- Increase category image space, give the five categories distinct soft colour backgrounds, improve text contrast, add hero lighting/orbit and photo highlight, stagger product/category/service transitions, touch feedback and FAQ entrance. All motion is finite; reduced-motion and existing low-data animated-media safeguards are retained. No new paid service, image download in app beyond existing catalogue or animation SDK.
- Local curated selection, fallback, homepage, motion, TEST safety, inert preview, delivery pricing, store controls, My Orders and order motion tests pass. Hosted preview and phone review pending. TEST version 2026.12.26-test-19c.1. Rollback: revert this commit on TEST review branch; never merge TEST into production main.

## Unreleased — 2026-12-26 — Phase 19B: TEST premium visual redesign
- Replace the rejected plain Phase 19A appearance with a warm ivory, burgundy and gold storefront; full-width gradient hero and one-shot light transition, intact original shop photo with gold framing, layered category panel, warmer product cards, contrasting delivery/guide panels, reorganized help/FAQ and refined mobile navigation. Preserve all Phase 19A catalogue discovery and TEST restrictions.
- Reuse two already-vendored finite order-motion WebP animations (truck delivery service and box), loaded only when their service illustration enters the viewport. Reduced motion disables motion; Save-Data and slow connections skip animated asset downloads but retain finite local CSS motion. Two existing guide stills provide visual fallback. Failure and page exit leave accessible static content. No new paid asset, network SDK, full-screen intro, checkout or catalogue data changes.
- Local HTML nesting, JS syntax, homepage and motion tests, TEST checkout isolation, inert preview, delivery pricing, store controls, My Orders and order-motion tests passed. Hosted desktop visual review performed; phone review and final follow-up preview remain pending. Existing unrelated legacy combined smoke limitations remain. Desktop hosted preview confirmed real photo, categories, cards, brands and footer; follow-up limits featured text height and keeps local CSS motion on slow networks. Version 2026.12.26-test-19b.2.
- Rollback: revert this review commit on ve-test-customer only. No production changes or external migrations. Prepare a separate production port only after owner approval.

## Unreleased — 2026-12-26 — Phase 19A: TEST homepage review
- Replace the long landing page with compact bilingual, mobile-first product discovery; retain the original real shop hero photo, category links from the existing validated catalogue, capped featured families, actual brand labels, verified public coupons, delivery/pickup, short buying instructions, FAQ and help.
- Add a homepage-only mobile shortcut bar and search/category query handoff to the catalogue. Do not load the automatic intro, duplicate popular renderer, unverified testimonials/counters or embedded map on this page. The existing introduction remains available on demand. No changes to the catalogue data, admin editor, order/notification/checkout scripts, registers, or hosts.
- TEST retains its existing contact, tracking and checkout guards. No production deployment or branch merge. The full production guide and app-wide navigation are not ported in this TEST review; the homepage includes concise ordering instructions.
- Local homepage contract and mocked catalogue tests, TEST isolation, inert Cloudflare preview, delivery pricing, store controls, My Orders and motion tests passed. Legacy combined production catalogue smoke test has pre-existing cart version and production-register assumptions on this TEST branch; full hosted visual review and browser interaction remain pending. Review on dedicated Netlify TEST deployment after owner merge into TEST only.
- Rollback: revert this review commit on ve-test-customer; do not merge TEST into main. No migrations or external configuration changes.

## Unreleased — 2026-12-26 — Phase 17A: TEST-only order notification consent
- Add a disabled-by-default, standalone TEST tracking extension with private device challenge/confirmation and independent opt-out. Reuse the existing tracking authorization; create a separate private TEST-only consent tab via owner setup. Fixed known production app denylist, bound TEST app, explicit activation switch, strict input/status validation, one device per order, five-minute challenge, four-attempt limit, three challenge reservations per rolling 15 minutes, no automatic retries. Only a generic challenge can be sent; no automatic order updates or customer-facing UI yet.
- Verification: existing tracking regression (286 prior assertions) and isolated mock provider consent tests passed, including wrong token/device/app/sheet, revocation, expiry, attempts, timeout, privacy, opt-out and source-row preservation. No actual sends, credentials, live setup or spreadsheet changes performed. Both production OneSignal apps remain untouched; dedicated TEST app is not yet present. Setup, deactivation and rollback: [Phase 17A instructions](docs/ORDER-PUSH-TEST.md). No catalogue, admin product editor, production branch or checkout modifications.

## Unreleased — 2026-12-26 — Phase 16B: TEST-only order motion
- Add five approved free IconScout illustrations as compact, rendered WebP status cards (not editable Lottie source); load only the current confirmed tracking state. Pickup completion uses success check, delivery completion uses delivered truck, and cancellation retains the original illustration. Reduced motion and missing media retain accessible text; no status or checkout behavior changed. Credit: Fit 3, Afrita Rusmawati, Israr Khan, Nanoagency and Freddy Jolly via IconScout.
- TEST browsing release 2026.12.26-test-16b.1. No catalogue, service worker, admin, Apps Script, tracking endpoint or customer data changes. Local render inspection, status mapping/fallback and TEST isolation regression; physical mobile/Netlify review pending. Rollback: revert this TEST PR only, preserving order data.
 
## Unreleased — 2026-12-22 — TEST Cloudflare preview build compatibility
- Cloudflare check on TEST PR #36 failed; the TEST branch lacked the configured build script and Wrangler preview block. Add a separate TEST-only build producing an inert informational page with no storefront, scripts, checkout, tracking, notifications, customer assets or production activation. Existing Netlify TEST deployment remains authoritative.
- Verification: local mock build passes for TEST/review branches even with a live flag, rejects main/missing CI branch, refuses unrelated output directories, and verifies the preview asset allowlist. External Cloudflare preview result remains pending. No Worker settings, production branch files, register, data or credentials changed. Rollback: revert this follow-up on TEST.

## Unreleased — 2026-12-22 — Phase 16A TEST synchronization
- Port reviewed My Orders UI and reliable refresh recovery from production PR #35 to the isolated TEST branch. Preserve fictional registration, TEST tracking endpoints and existing safety banner; disable calling and use TEST-specific fulfilment copy. Checkout changes only the tracking panel wording and cache version.
- Add TEST-only, explicit browsing-page release checks (release 2026.12.22-test-16a.1) on the canonical TEST origin; never on production, previews, checkout, or tracking, never clear saved data or force reload. Existing disabled PWA installation/offline policy remains unchanged.
- Verification: local syntax, mocked order-centre and browsing release tests, TEST-only endpoint/origin and contact guard regression passed. Netlify deployment and physical mobile verification pending.
- No catalogue, settings, order data, register endpoints, credentials, service-worker, admin, or Apps Script changes. Rollback by reverting the TEST PR; private links remain untouched. Production PR #35 remains independent.

## Unreleased — 2026-12-22 — Tracking checkout timeout follow-up
- The dedicated TEST checkout acknowledged a fictional order; owner confirmed the row in TEST Sheets and admin Orders. Initial tracking enrolment timed out or failed; retry from My Orders succeeded and actual pending status was displayed. Checkout had a 3.5s transport timeout while My Orders uses 12s. Use the existing 12s default transport timeout in checkout, keeping the separate 3.5s WhatsApp wait limit unchanged. No change to access proofs, routing, data, or Apps Script. No production deployment or rate activation.
- Verification: local regression of transport/wait separation and existing public suite; fresh live checkout after deployment pending. Rollback: revert checkout timeout commit; saved pending tokens remain retryable from My Orders. Related admin PR #19 / public PR #22.
 
## Unreleased — 2026-12-21 — Phase 12A.3B: Authoritative delivery estimate
- **Scope:** Shared customer/register delivery pricing with bilingual name and PIN matching, fixed/free/manual quotation, minimum/availability checks, version 3 request for enabled pricing, unchanged v1/v2 pickup and disabled delivery. Existing invoice, PDF, WhatsApp and address/fee/total Sheet columns. No actual village/rate data invented or enabled.
- **Security:** Server independently fetches the exact bound register's environment configuration and verifies the fee from validated catalogue/discount totals; rejects stale or tampered charges and legacy new delivery requests if pricing is enabled. Exact already-registered retries retain their original acknowledgement. Unavailable/invalid config blocks new delivery without affecting pickup.
- **Verification:** Full public smoke suite and mocked register, fixed/free/manual quotes, wrong PIN, forged fee, config outage, retry and tracking-compatible acknowledgement passed. Separate TEST customer demo available; owner deployed script and live integration test pending.
- **Release / rollback:** See [Phase 12A.3B](PHASE-12A3B.md). Keep rates disabled until admin Orders bridge can show numeric estimates and owner approves actual rules. No Sheet schema changes; deploy compatible register on existing URL only. Do not downgrade after accepting v3 records.

## Unreleased — 2026-12-21 — Phase 12A.3A: Inactive delivery configuration
- **Scope:** Add an empty, disabled delivery-settings.json, with unknown villages defaulting to shop-confirmed delivery. No customer UI, catalogue, prices, register, Apps Script or Sheet changes.
- **Verification:** JSON defaults inspected; companion admin publishing tests verify inactive-only saving and fixed TEST/production branches. Live TEST publication pending.
- **Rollback:** Revert configuration seed only if no owner settings are stored; otherwise preserve configuration and history. Future server-side checkout integration requires separate review.

## Unreleased — 2026-12-21 — Pickup address (Phase 12A.2 follow-up)
- **Scope:** Add a bilingual optional pickup address, independent of delivery fields. Estimate, WhatsApp, and private register use the existing address column; no column changes, fees, catalogue updates or new secrets.
- **Compatibility:** Non-empty pickup address uses request v2; old servers safely reject it. Existing v1 pickup/delivery and exact retries keep their original fingerprints; successful v2 responses keep tracking-compatible acknowledgement v1 with a confirmation flag. 
- **Verification:** Both checkout snapshots passed local validation/ack tests; full public suite and mocked register (including v2 literal cell, exact retry, unchanged fee/sequence schema) passed. Actual TEST deployment and tracking verification pending.
- **Release / rollback:** See [pickup address deployment](PICKUP-ADDRESS-SETUP.md). Update the existing TEST register script first, test, then update the existing PRODUCTION script before merging public UI. Roll back UI independently; retain v2 server acceptance once v2 orders exist.

## Unreleased — 2026-12-21 — Phase 12A.2: Delivery contact fields
- **Scope:** TEST-only checkout: village and six-digit PIN for home delivery; pickup clears these fields. Canonical combined existing delivery address, including estimate and WhatsApp. No change to product editor, catalogue data, fees, order number, or register schema.
- **Verification:** New deterministic helper and checkout-wiring checks pass on both review and TEST snapshots; live fictional TEST order and owner review pending. See [release notes](PHASE-12A2.md).
- **Compatibility / rollback:** Existing address field bounded to 280 characters; exact legacy in-tab retry remains possible. No automatic delivery fees or server-side PIN enforcement yet. Revert this PR or separate TEST commit; no data migration.
- **Related:** [Admin delivery draft PR #19](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin/pull/19).

## Unreleased — 2026-12-21 — Change-record standard
- **Scope:** Documentation only. Add this changelog, repository change-management instructions and the pull-request template.
- **Reason:** Keep a durable record of the purpose, implementation, checks and recovery of each change, even across future sessions.
- **Verification:** Existing main documentation and recent commit history inspected; PR diff should contain only the three new documentation files. No website, catalogue, Apps Script or deployment setting is changed by this PR.
- **Rollback:** Revert the documentation PR if necessary. No runtime or external data migration.

## 2026-12-21 — Phase 11B: Dedicated TEST customer and admin destinations
- **Scope:** Dedicated public TEST-only branch [ve-test-customer](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/tree/ve-test-customer), separate from production main. Companion [Admin PR #16](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin/pull/16).
- **Verification:** Owner reported successful operation after deployment; independent comprehensive live retesting is not recorded here. See [TEST workspace notes](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/blob/ve-test-customer/TEST-WORKSPACE.md).
- **Rollback:** Restore a verified prior TEST-only commit through a reviewed change on that branch if required; keep production main unaffected. Never merge the dedicated TEST branch into main.

## Historical baseline — selected existing main milestones
The following entries are taken from recent GitHub commit titles and UTC commit dates, not a reconstruction of test results. A milestone title describes what that commit claimed; it does not prove a particular deployment or external configuration succeeded. Earlier history, individual fixes and routine publishing are preserved in the [full commit history](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commits/main/).

| Commit date (UTC) | Recorded title | Commit |
| --- | --- | --- |
| 2026-12-21 | Match restriction guard to established production register title (#19) | [bf8df5a313](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/bf8df5a313c2e9cb499f34ef1eab0ccfbb1216f6) |
| 2026-12-21 | Phase 11A.2 — MRP availability (TEST preview only) (#18) | [fae5228645](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/fae52286454c5eead348cc556e6fa073ba19bd70) |
| 2026-12-21 | Phase 10A.2 — Customer complaint form (#17) | [41025da2e4](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/41025da2e4b59e087364b30b725f34d2a5754497) |
| 2026-12-21 | Phase 10A.1 — Finalized business policies v1.0 (#16) | [51b1efb7ef](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/51b1efb7efd4d8d104690c3555d05c3482cf86a7) |
| 2026-12-21 | Add Google Search Console site verification file (#15) | [e0e7b4ac14](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/e0e7b4ac14826d1bb390a043c82d06e4612d908c) |
| 2026-12-21 | Phase 10A — Essential Google Search SEO and sitemap (#14) | [9656a9f8c1](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/9656a9f8c17eddd301ac900f190cb7ed0f2b4a4c) |
| 2026-12-21 | Phase 9 PWA — Optional app installation and fresh updates (#13) | [a699fa6107](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/a699fa6107d92f61f5bf65e485d1b75361e6505a) |
| 2026-12-20 | Phase 8B — Safe PWA caching and order abuse protection (#12) | [8f25320849](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/8f2532084968757ef6c19f7c83fd3fd9462466a0) |
| 2026-12-18 | Phase 7A — Account-free order tracking design preview (#11) | [129cfac001](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/129cfac001080c2f2915597a340d0ccf92deb013) |
| 2026-12-18 | Phase 5 — Public coupon visibility in checkout (#10) | [8b6b4ab401](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/8b6b4ab40152c636fa609f71c1d39c401c1a74c1) |
| 2026-12-17 | Phase 4: private estimate register and sequential numbering (#9) | [60549e221e](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/60549e221e4279c30a7877ad1f4349a51ce0570b) |
| 2026-12-17 | Phases 1–3: final customer estimate experience (#8) | [6e053d53f7](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/6e053d53f7a8817fb1544c7e7d67ae9364e839d0) |
| 2026-12-17 | Sequential estimate references, business terms and polished invoice (#7) | [143b00006c](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/143b00006c16a7977a838fe6787d04e318e647f1) |
| 2026-12-17 | मेरी पर्ची — branded estimates, direct PDF download and subtle checkout animations (#6) | [c04bf4abbe](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/c04bf4abbe69f9da080ea89ae7ebcbf850386843) |
| 2026-12-17 | मेरी पर्ची — review a printable shop estimate before choosing delivery (#5) | [3f7f35925b](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/3f7f35925b82a2fd3b1bf58bea3d7de319cb061e) |
| 2026-12-06 | Merge pull request #4 from Amitbhai-2152/feat/product-family-groups-20261206 | [b8c4da8130](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/b8c4da8130fd45f6bac22037a2c43285cb67d781) |
| 2026-12-05 | Merge pull request #3 from Amitbhai-2152/improve/public-category-dropdown-20261205 | [89e029a353](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/89e029a353be0992df9bb0648dea42642f7e5372) |
| 2026-12-05 | Merge pull request #2 from Amitbhai-2152/improve/public-category-navigation-20261205 | [3709f463ed](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/3709f463ed7b5b9244a01726b97296f7daaea595) |
| 2026-12-05 | Merge pull request #1 from Amitbhai-2152/improve/public-catalogue-reliability-20261205 | [5bdfaae334](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/commit/5bdfaae334cb95322528befedd570971267fb109) |

## Entry format for future changes
- Date (IST), phase/title and target environment
- Purpose, behaviour and affected files/components
- Related PR/commit links
- Tests performed/results, pending checks and limitations
- External setup/migration (non-sensitive), compatibility and rollback
