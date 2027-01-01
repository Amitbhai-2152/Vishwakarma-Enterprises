# Vishwakarma Enterprises — Public Storefront

Customer-facing website and installable web app for Vishwakarma Enterprises, a local hardware and plumbing retailer in Kajpa, near Jakhim Railway Station, Rafiganj, Aurangabad, Bihar, India. It supports counter sales, product enquiries, estimates, pickup/delivery and order tracking. It is not a marketplace or an online payment gateway.

**Production storefront:** https://vishwakarma-enterprises.navodaya2152.workers.dev/  
**Companion repository:** [Vishwakarma-Enterprises-Admin](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin)  
**Authenticated admin:** https://leafy-panda-558fad.netlify.app/  
**Handoff baseline:** 31 December 2026, public `main` commit `81ed163` before this documentation update. Runtime configuration and business data can change independently of this README.

## Start here — new developers and AI assistants

1. Read this README and the companion admin README before editing. Treat the two repositories as one system with separate public and private responsibilities.
2. Examine current source, tests and actual deployment. Historical pilot files, past verification and repository merges do not prove that a runtime feature is active today.
3. The authoritative product catalogue is in the admin repo. Never replace it with demo data, reset product IDs, bulk-change prices/stock/images or alter Manage Products without explicit owner approval.
4. Keep real and isolated review/test deployments separate. Do not create real orders, complaints, payments or notification sends in production merely to test.
5. Prioritize simple, reliable retail use, minimal manual work, existing free-tier infrastructure, small reviewable changes, regression tests and a rollback plan. No new paid services or expansion without approval.

## Architecture and ownership

| Layer | Responsibility |
| --- | --- |
| This repository | Hindi-first bilingual public HTML/CSS/JavaScript, product browsing, slip/checkout, tracking, consent, policies and app guidance |
| Cloudflare Workers | Generated public static production deployment and isolated review builds |
| Admin GitHub repository | Canonical `data/products.json`, product images, permanent product ID counter |
| Netlify admin site | Authenticated catalogue publication, staff price authorization, private business tools and server-side bridges |
| Google Apps Script and Sheets | Private estimate/order registration, authoritative validation, numbering, operational ledgers and status |
| Cloudflare Workers + D1 | Customer notification enrollment, verification, campaign approval and execution; source and schema maintained in admin repo |
| Firebase Cloud Messaging and OneSignal | Opt-in promotional alerts; separate existing OneSignal individual-order notification path |

The public client is a static/vanilla JavaScript application. It uses narrowly scoped service interfaces, not direct access to private Sheets or financial records. No private GitHub token, service-account key or private bridge signing key belongs in the public browser.

## Customer pages and workflows

| Page | Function |
| --- | --- |
| `index.html` | Real shop branding/photos, search, categories, popular products, brands, offers, help, app installation and notification invitation |
| `products.html` | Search by name, brand, size and category, filtering, sort and product family grouping |
| `product.html?id=P…` | Bilingual description/features, technical specs when available, photo, size/quantity, MRP or enquiry and add-to-slip |
| `cart.html` | Shopping slip/estimate, offers, pickup/delivery, customer details, WhatsApp request, print/PDF and authorized retail checkout |
| `track.html` | My Orders, private tracking links and authorized order status |
| `order-notifications.html`, `order-notification-verify.html` | Separate individual order notification consent and ownership proof |
| `firebase-notifications.html` | Promotional notification preference and withdrawal in applicable generated release modes |
| `complaint.html` | Support form: name/mobile/issue, optional order reference |
| `user-guide.html`, `offline.html` | Bilingual help and safe offline fallback |
| `privacy.html`, `terms.html`, `delivery.html`, `returns.html` | Business policies and privacy information |

The catalogue covers hardware and plumbing products such as PVC, UPVC, CPVC and SWR pipes/fittings, pumps, valves, sanitaryware, water tanks, bathroom fittings and related supplies. Category and brand choices reflect actual catalogue data.

### Catalogue, prices and offers

- `js/product-repository.js` fetches the canonical admin repo's `data/products.json` and validates local store controls. It handles failed requests and does not own the authoritative data.
- Product schema includes permanent IDs, brand/category, family ID where applicable, bilingual names/descriptions/features/specifications, size variants, MRP, unit, availability, primary image and featured flag. Family grouping does not change stable inventory IDs.
- `data/catalogue-controls.json` controls public prices, orders, delivery, pickup, offers, install, tracking, announcements and limits. At handoff `mrpMode` is `inquire`. Zero/missing MRP means price enquiry, not a free product; availability may require shop confirmation.
- `data/delivery-settings.json` contains village/PIN pricing rules. Baseline Kajpa fixed delivery ₹20, minimum ₹100; unknown villages request a quote; free delivery disabled. Verify current settings, not these historical numbers.
- `data/offers.json` contains offer rules. Preserve dates, applicability, caps, rounding and no unintended stacking.
- The public site reads the committed catalogue directly; a catalogue-only publication does not need a separate storefront redeploy. GitHub raw content/network availability is an external dependency. Do not silently use stale price data to submit checkout.

### Shopping slip, estimate, counter sale and tracking

The public cart is an estimate/request, not proof of payment or confirmed fulfillment. It uses integer paise arithmetic, server-authoritative validation for prices, offers, delivery and identity, and requires the appropriate customer details (name/mobile and delivery address for home delivery). WhatsApp handoff follows acknowledged registration. Private tracking links are provided as applicable.

Authorized staff mode uses the existing shop selling-price code inside checkout for per-sale price overrides without changing public MRP. **Fully paid walk-in pickup** may omit customer details under server authorization. Do not extend anonymous sale to ordinary public, unpaid, partial payment or home delivery orders; do not invent a customer's phone number. Payment state records full, partial or unpaid amounts; this is not online payment settlement.

The customer-facing opaque reference is distinct from the private sequential estimate number (stored in the private register). Preserve locking, exact retries, collision handling and the Apps Script property `PRIVATE_REGISTER_HIGH_WATER`; do not reset the number when records are cleaned up or restored. The private tracking link must remain token-bound and recipient-specific. Supported status transitions include unconfirmed, confirmed, ready/out for delivery, completed and cancelled, subject to server/type-specific validation. An order status is not a receipt.

## Notification system — keep both existing providers safe

- `js/notifications.js` manages OneSignal and the unified homepage consent entry. `js/customer-firebase-consent.js`, `js/customer-firebase-core.js` and `push/firebase/` implement the customer FCM path.
- The public invitation is brief customer-facing Hindi/English, not technical provider language. Accurate provider disclosures remain in the privacy policy.
- Browser notification permission alone does not establish registration or verification with both providers. Enrollment must be explicit, verified, revocable and recipient-scoped. No silent subscription.
- Promotional consent and individual order notifications are distinct. The latter must only go to the verified device/recipient for that order. Never share order information with a promotional group.
- Existing Firebase and OneSignal can both operate; avoid duplicate broadcasts to customers enrolled on both. Provider acceptance is not proof of delivery. Never auto-retry an uncertain send.
- The protected permanent enrollment and campaign consoles/Workers and D1 schemas are maintained in the companion admin repo. The historical owner/FID/enrollment pilots are not the production customer architecture. Verify current release and flags; do not activate a legacy pilot to fix a UI problem.

## Source map

| Path | Responsibility |
| --- | --- |
| `js/shop-catalogue.js`, `js/product.js`, `js/product-repository.js` | Catalogue retrieval, grouping, search and detail rendering |
| `js/slip.js`, `js/bill.js`, `js/estimate-model.js`, `js/estimate-reference.js` | Slip/checkout, money calculations, display and estimate references |
| `js/register-config.js`, `js/register-client.js`, `apps-script/Code.gs` | Register transport and authoritative server validation |
| `js/staff-price-mode.js`, `js/staff-price-handoff.js`, `scripts/staff-sale-live.mjs`, `apps-script/StaffPriceProduction.js` | Authenticated shop checkout and staff payment logic |
| `js/delivery-contact.js`, `js/delivery-pricing.js`, `js/offer-model.js` | Address and delivery/offer calculation |
| `js/tracking-client.js`, `js/tracking-config.js`, `js/order-tracking.js`, `apps-script/TrackingProduction.gs` | Private order tracking |
| `js/order-push-pilot.js`, `js/order-push-device.js` | Individual-order push; filename does not establish present activation |
| `customer-complaint.js`, `complaint-motion.js` | Customer support |
| `js/translations.js`, `js/layout.js`, CSS/motion assets | Bilingual responsive and animated interface |
| `service-worker.js`, `manifest.json`, `js/pwa.js`, `js/app-updates.js`, `app-release.json` | Installable app, offline fallback and explicit update handling |
| `scripts/build-cloudflare-preview.mjs`, `wrangler.jsonc` | Generate safe review/live asset set |
| `tests/*.mjs` | Regression contracts using mocked/isolated flows |

The admin repo owns operational bridge implementation, catalogue management, financial tools, customer management and notification release code. A GitHub commit does not itself redeploy a separate Apps Script or Worker.

## Safe development and deployment

The public build defaults to **review mode**. From the repository root with Node.js:

```sh
node scripts/build-cloudflare-preview.mjs
node tests/public-catalogue-smoke.mjs
node tests/register-smoke.mjs
node tests/staff-walk-in.mjs
```

Read the current GitHub Actions workflow and other `tests/*.mjs` for the complete regression suite. Use a local static HTTP server to view generated `.cloudflare-preview` output; `file://` may not support the modules. Review builds disable real integrations/use isolated samples.

The production build is explicitly guarded by `VE_CLOUDFLARE_LIVE`, Cloudflare CI and main-branch checks. Additional existing switches include `VE_STAFF_SALE_PAYMENT_LIVE`, `VE_CUSTOMER_FCM_PUBLIC_RELEASE`, `VE_CUSTOMER_FCM_OWNER_ACCEPTANCE` and `VE_CLOUDFLARE_ONESIGNAL_APP_ID`. Read exact activation predicates in the build script. Owner acceptance and public FCM release are mutually exclusive. Build generates `.cloudflare-preview`; Wrangler deploys configured assets without rewriting source files. Do not broaden origins, CI predicates or credentials to make a preview work.

Keep secrets server-side in approved environments; no secret values in README, code, logs, chats, browser storage or build output. Do not change production variables or enable sends simply to prove a page loads. Retain existing provider, test/prod, privacy and server safeguards.

PWA service worker deliberately avoids caching checkout, tracking and live catalogue data; it uses scoped limited assets and safe offline fallback. Avoid stale orders, forced reloads and cross-project cache removal. Preserve app manifest, maskable icons, bilingual responsive navigation, reduced-motion handling and installation guidance.

SEO includes homepage/catalogue canonical metadata, business structured data and sitemap. Private/transactional pages use noindex, and individual product detail pages currently have noindex. Do not claim Google indexing or alter this policy without a decision.

## Handoff status and known limitations

- [Public regression run 52952401855](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises/actions/runs/52952401855) passed catalogue and full regression jobs (36 named suites). Tests are not proof of all live integrations.
- The live storefront was sampled on desktop-like and 390px mobile viewports: homepage, catalogue, product detail, empty slip, tracking landing and complaint form. No live order, complaint or notification was submitted in the final audit.
- Owner previously confirmed promotional enrollment/delivery, verification, withdrawal and activation. Device/provider state can change; live configuration was not independently audited during this handoff.
- Baseline catalogue: 177 products, 744 size variants, 117 public groups. Most variant prices and stock information remained incomplete; update gradually in normal business operation, never reset the catalogue.
- First genuine production sale following the owner's fake-order cleanup was not independently verified. Check numbering/payment/record consistency during real operation, preserving existing invoice high-water state.
- Live complaint delivery, heavy traffic, current provider configurations, formal security penetration testing and Google indexing are unverified.
- Older open tabs sometimes still show the earlier release. Homepage wording update became visible after reopening; exact cause of a previously reported intermittent admin stale display was not established. P167's update was verified in GitHub and owner admin display.

## Maintenance principles

Use the existing low-cost architecture; free-tier quotas and deployment policies can change, so no cost guarantee. Prioritize actual shop usage, frequently sold product prices/stock and real user feedback. Before changing business logic, inspect both repositories, preserve existing data, obtain required authorization, back up relevant operational storage, use an isolated test, make a reviewable change and verify the exact deployment. Never mutate orders/finance, product catalogue, customer consent or credentials as a side effect of redesign, documentation or testing.

See the [admin README](https://github.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin#readme) for protected operational details, source relationships and deployment safeguards.
