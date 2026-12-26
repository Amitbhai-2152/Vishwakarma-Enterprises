# Change log — Vishwakarma Enterprises (Public website)

This log records reviewed developer changes, their verification and recovery notes. New entries go at the top. Git commit history remains the authoritative record of exact file changes, timestamps and data-publishing commits. See [AGENTS.md](AGENTS.md) for the required process.

## Unreleased — 2026-12-26 — Phase 16C: production order motion
- Port the five locally rendered, finite IconScout status cards from approved TEST PR #37 (owner reported successful TEST verification). Only the actual status is animated; completed pickup uses a check, delivery completion uses the delivered truck, cancellation retains original artwork, reduced motion hides decorative motion, and failures fall back without changing order text. Credits in footer; original editable assets not published.
- Production release 2026.12.26-16c.1; include the five WebPs and existing fallback renderer in the explicit Cloudflare asset allowlist. No build activation or origin gate change. No price, catalogue, register, notification, checkout, private-link storage, admin product editor, service worker or data changes.
- Verification: local status-motion, My Orders, release, transport/PWA and simulated Cloudflare build regression; live Cloudflare deployment and actual mobile production verification pending. Revert this PR on main to restore the previous UI and build manifest; existing orders remain unchanged. TEST branch remains separate.

## Unreleased — 2026-12-22 — Phase 16A: customer order centre
- Redesign the public My orders list, saved-link cards, empty state, order detail hierarchy, truthful next-action guidance, shop call, checked time and mobile layout. Preserve the real registered/confirmed/pickup/dispatched/completed/cancelled states, existing private-token storage and exact backend response contract.
- Keep last successfully retrieved status during transient connection errors, clearly label stale/offline data, clear the order on explicit unavailable responses, resume on reconnect and retain existing visible-only polling. No new network requests for the saved list.
- Verification: offline UI regression, client transport, checkout deadline, release and PWA safety tests passed. Visual browser inspection and physical-device verification remain pending.
- Clarify the post-registration tracking panel; no checkout submission, WhatsApp redirect, pricing, order, spreadsheet, admin, API or data changes. Bump public asset and installed app release metadata. Rollback: revert this reviewed patch without removing private links or changing order data.

## Unreleased — 2026-12-22 — Phase 15C: web push subscription repair
- Fix explicitly requested web push enrollment when browser permission is granted and the SDK reports opted-in but has no push token. Request provider registration before opting in; require permission, token and confirmed subscription ID before displaying success. Preserve consent, opt-out, origin isolation and worker scope.
- Owner confirmed the laptop subscribed after the manual SDK registration call. Regression mocks cover missing token, registration refusal, existing token, delayed ID and no registration from stop. Physical-device verification of the deployed patch remains pending.
- Bump the installed app release and notification script cache version. No sender, pricing, order, catalogue, admin, storage or deployment configuration changes. Roll back by reverting this reviewed patch; existing provider subscriptions are not deleted.

## Unreleased — 2026-12-22 — production build activation diagnostics
- Owner reported retry build #93a17465 remained review-only. Add status-only build log for the existing activation phrase, Cloudflare CI marker and main branch checks. No condition changed, no secrets printed, no source runtime or production data changes. Fresh main build follows owner review/merge.
- Verification: local syntax check and fixture review/live isolation and rollback tests passed. Actual main build log and production verification pending. Rollback: revert this diagnostic-only PR.

## Unreleased — 2026-12-22 — Cloudflare Preview configuration repair
- Owner-provided Cloudflare log confirms review build succeeded (84 assets; checkout disabled); Wrangler Preview deployment failed because `previews` was absent. Add empty `previews` block as required by Cloudflare's Preview configuration docs. Static assets and production configuration otherwise unchanged. Local JSON parse and exact field comparison passed; actual Cloudflare Preview rebuild pending.
- Rollback: revert this configuration-only change if needed; production gate, checkout isolation, source data and existing hosting unchanged. Related PR #32.

## Unreleased — 2026-12-22 — Phase 15A.2/3: staged Cloudflare activation
- Review homepage and catalogue verified at the new workers.dev address. Generated export remains review-only by default; exact production CI branch + explicit owner build variable required for live output. Exact new origin/path gates for orders, tracking, complaints, PWA and optional separately configured push; preserve source, private data, current GitHub and TEST behaviour. Updated canonical and sitemap in live output only. Paired admin review branch: `phase15b-cloudflare-complaints`.
- Local fixture checks passed: default and non-main review, live exact origin, preview/foreign origin rejection, source controls unchanged, old OneSignal app ID rejected, separate app opt-in configured only in export, rollback to review. Actual live build, provider settings, backend and physical-device verification pending. No live order or notification sent. Roll back by removing the activation variable and rebuilding; see migration runbook.

## Unreleased — 2026-12-22 — Phase 15A.1: isolated Cloudflare review deployment
- Prepare a static-only Workers Free review build and setup runbook. Build output contains only explicit public assets, retains exact HTML paths, disables shop actions in the generated copy and sends noindex/no-store headers. Existing runtime code and production settings remain unchanged; no provider account or deployment has been configured.
- Verification: local fixture build, repeat build, missing-file guard, output-only control changes, tracking production client (57 assertions), notification foundation, PWA safety and store control tests passed. Full remote checkout build, Cloudflare live routing/headers, account plan, mobile checks and origin-specific production configuration remain pending.
- Rollback: revert this preparation PR; if deployed separately, disconnect/disable the review project after owner review. Do not restore or delete production records. See [Cloudflare migration runbook](docs/CLOUDFLARE-MIGRATION.md).

## Unreleased — 2026-12-22 — Phase 14D: compact notification invitation
- Owner requested a short homepage popup without technical provider wording. Use a concise bilingual invitation, enable and Not now buttons, and privacy-policy link to existing provider disclosure. Show nonmodal invitation after a short delay only on supported online homepage with undecided permission; defer during intro/update notice and suppress repeated invitations for seven days with a local path-scoped display timestamp (no identity/subscription data). Controls remain inline after dismissal, or storage failure. No automatic native prompts, SDK loads, or provider configuration changes. Release 2026.12.22-14d.1.
- Verification: 16/16 local Node 24 regression suites and generated register bundle check passed; popup/permission/SDK behavior mocked. A local visual browser run could not start because its Chromium binary was unavailable. Live visual and device verification pending. No product editor, catalogue, orders, delivery rates, Sheets or Apps Script changes.
- Rollback: revert this reviewed change to restore inline controls; preserve subscriptions and worker path.

## Unreleased — 2026-12-22 — Phase 14C: simpler push permission
- Owner requested removal of the separate technical connection step. Ask for browser permission directly on the explicit enable click, before any third-party SDK request; only grant allows initialization and opt-in. Dismissal leaves a retry; denial shows settings instructions without repeated prompts. Existing permission holders can opt out directly, without first enabling; a browser that requires another gesture can use the same enable button again. Keep production app ID, scope, privacy disclosure, no automatic prompts and TEST isolation unchanged. Release 2026.12.22-14c.1.
- Prior first targeted production push was dispatched to one subscription and owner confirmed phone display. Verification: 16/16 local Node 24 regression suites and generated register bundle check passed; notification SDK and permission tests use mocks. Live first-time permission, dismissal, blocked settings, and opt-out/re-enable remain pending. No provider changes, sends, catalogue, order, product editor, delivery rates, spreadsheets or Apps Script changes.
- Rollback: revert this reviewed change to the prior two-step controls; preserve existing subscriptions and dedicated worker URL/scope.

## Unreleased — 2026-12-22 — Phase 14B: production web push enrollment
- Owner approved direct voluntary production enrollment on the existing OneSignal Free app, skipping a private pilot. Provider web configuration was read back at the canonical GitHub Pages origin; no paid channels, billing changes, automatic campaigns or messages. Enable only the production entry using the public App ID and owner-reviewed cost/privacy flags; keep TEST and previews disabled. Update the bilingual privacy notice with optional provider processing, opt-out and deletion contact. Bump release to 2026.12.22-14b.1.
- Verification: 16/16 local Node 24 regression suites and generated register bundle check passed (mocked notification SDK); physical-device subscription, delivery, opt-out and re-subscription remain pending. The original PWA worker, separate push worker, product data, editor, pricing, order and complaint systems, Sheets and Apps Script are unchanged.
- Rollback: stop any sends at the provider first and revert this reviewed change; reverting website enrollment does not revoke previously registered subscriptions. Preserve the worker path and opt-out access for existing subscriptions. No change to TEST branch.

## Unreleased — 2026-12-22 — Phase 14A: disabled web push foundation
- Owner requested promotional app notifications with zero additional cost. Prepare OneSignal Free web push only: optional bilingual homepage controls, two explicit actions (connect/manage with provider disclosure, then enable), native permission, opt-out, fail-soft timeout/offline and no auto-prompt, automatic resubscribe or welcome message. Both approved origin-specific configurations remain disabled with blank provider App IDs and cost/privacy review flags false. Other origins, previews and non-home routes cannot initialize; the external SDK is loaded only by an explicit connect action after all flags are reviewed. Separate stable push-worker scope leaves existing PWA and app update behavior intact. Bump code release to 2026.12.22-14a.1.
- No OneSignal account, subscription or live message was created; no sender, billing, paid trial, payment data, scheduling, database, credential or private customer details added. The free-plan flag records owner review and is not a provider billing check. No production or TEST activation; public TEST branch remains unchanged. The owner must verify the free plan without payment details, review the business privacy notice, and configure a separate TEST provider app/ID on a TEST-based review branch before any subscriptions; see docs/NOTIFICATIONS.md for setup, limits and stops.
- Verification: 16/16 public Node 24 regression suites and generated register bundle check passed. New mocked tests cover disabled gates, distinct origins/IDs, absent third-party requests before explicit connection, opt-in/out, supported/denied/offline and provider failure/timeout, separate worker scope and no other pages. No real OneSignal SDK or delivery test yet; actual consent behavior, push unsubscribe and physical-device tests required in isolated TEST. No product/editor, catalogue, delivery pricing, checkout, orders, customer data, Sheets or Apps Script changes.
- Rollback: revert this reviewed foundation change before activation; no external account/data recovery required. After activation, stop campaigns at the provider first; disabling website controls alone cannot stop already subscribed devices from receiving provider-side pushes. Do not remove a registered production worker URL without a separate migration/recovery plan.

## Unreleased — 2026-12-22 — Phase 13D.2: full installed app name
- Owner requested the full business name on the app. Set manifest short_name to Vishwakarma Enterprises (name was already correct). Preserve the existing manifest ID, scope, start URL, icons and installation identity. Device launchers can truncate long names; Chrome may update already-installed manifest metadata later than website content. Bump the app release marker to 2026.12.22-13d.2 so the previous 13D.1 browsing release can detect the new version.
- Verification: PWA regression now asserts full name and unchanged identity; all 15 local Node 24 public suites and generated register bundle check passed. GitHub checks and owner-installed app label / release notification acceptance pending. No app storage, product/editor, prices, orders, Sheets, Apps Script or TEST changes.
- Rollback: revert this reviewed change; existing browsers may take time to refresh their installed manifest metadata.

## Unreleased — 2026-12-22 — Phase 13D: safe app release updates
- Owner confirmed current website features appear in mobile Chrome but are missing in the installed app. Add a scoped release marker, bilingual version/refresh controls and an update notification on the home and catalogue pages. Check on initial navigation, page restore, focus, foreground and reconnection, rate-limited to one passive check per 30 seconds. Release requests use no-store, a unique query and a bounded timeout. Different release IDs (including rollback) are detected; the current page never reloads automatically. Explicit refresh reopens only the same browsing URL with a cache-busting query, preserving existing query/hash and stored cart; transient catalogue search/filter selections may reset.
- Update controls are deliberately absent from checkout, product detail, tracking, complaint and policy pages; safe path is also checked at click and after the release request. No local/session storage or cache writes/deletion by the updater, no service worker or install flow changes. Version shared layout script links in the two browsing pages to help revalidate the owner-reported missing menu and policy content. Existing installed copies must navigate/reopen online once to receive the new updater; a copy installed from a different origin must be checked independently.
- Release maintenance: for each reviewed public website code release, run `node scripts/set-app-release.mjs YYYY.MM.DD-release-id` with a new unique ID and commit the generated manifest and two HTML markers in the same PR. Routine live catalogue/price/settings publishing need not bump the code release; the manual refresh remains available. This is a developer release marker, not a new build/deployment service or an installed package version.
- Verification: 15/15 local Node 24 regression suites passed (including mocked release detection, safe route guards, online/offline, rollback, language, manual refresh, scope and failure tests); generated register bundle check and release marker helper passed. GitHub CI and physical installed-app acceptance pending. No catalogue records, rates, admin/product editor, customer records, Apps Script, Sheets, TEST or production deployment configuration changes (only a no-store static header for the marker on Netlify). 
- Rollback: revert this reviewed change, including marker and helper. No customer data or external settings need restoration. Older open clients may require normal navigation/reopening to see any reverted code.

## Unreleased — 2026-12-22 — Phase 13C.1: reduce homepage intro lag
- Owner reported mobile lag; audit found the homepage auto-loaded a canvas/audio intro each visit, with a 45s watchdog and a hidden iframe retained after exit. Bypass the heavy iframe on narrow screens, primary coarse touch pointers, reduced-motion or data-saving/slow connections. Desktop intro plays at most once per tab session; storage failure bypasses it. Defer both controller scripts; never pre-hide homepage when scripts fail. Shorter 3.5s ready / 14s total watchdogs, immediate skip/failure and cleanup of iframe/listeners after finish, skip/error or navigation. Keep the original 3D artwork, soundtrack and standalone intro file unchanged.
- Verification: new mocked DOM policy, session, fail-open, trust, timer and teardown regression; 14/14 public test entry points passed locally on Node 24; generated register bundle unchanged. Real mobile responsiveness and timing require owner device verification after review/deployment. No actual orders, catalogue, admin/product editor, pricing, service worker, Apps Script or Sheet changes.
- Rollback: revert this reviewed homepage/controller/config/test/changelog change only; no external configuration or customer records to restore.

## Unreleased — 2026-12-22 — Phase 13A: comprehensive automated regression checks
- Add a separate read-only full-regression CI job, preserving the existing workflow name, triggers and smoke job. Discover and run all 13 current public regression entry points (tests/*.mjs) covering registration, tracking, fulfilment, catalogue, controls, offers, PWA and SEO; check the generated Apps Script bundle against its source. Report each suite independently and fail the job if any suite fails; no deployment, external credentials, data writes, branch protection or required-check changes.
- Verification: Phase 13 local Node 24 regression 13/13 public entry points passed on the pinned production source; new GitHub Actions Node 20 job must pass on this PR before owner review. Tests use mock services; no new live orders or live deployment checks. Runtime, product editor and configured rates unchanged.
- Counterpart review branch: Vishwakarma-Enterprises-Admin / phase13a-full-regression. Rollback: revert only the workflow and changelog change; no external configuration or records to restore.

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
- **Scope:** Checkout only: village and six-digit PIN for home delivery; pickup clears these fields. Canonical combined existing delivery address, including estimate and WhatsApp. No change to product editor, catalogue data, fees, order number, or register schema.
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
