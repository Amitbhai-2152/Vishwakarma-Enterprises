# Phase 24B — staff pricing TEST contract (not deployed)

## Review today

Use the generated Cloudflare cart-review.html, public sample code STAFF-DEMO, and fictional data. Save/reset should keep the edited row in view and show inline feedback. Published demo coupons and automatic offers are evaluated against the edited selling subtotal, with ordinary best-single-offer rules. Use DEMO10 for a sample 10% offer when eligible. Sample registration remains browser-local; do not enter real customer details or a real password.

## Server-side foundation

The existing estimate Apps Script bundle now includes a separately gated TEST-only signed request path. This is not the admin login implementation or a browser API. Unsigned submissions continue to require the current catalogue price. No external settings, real orders, script deployments, or admin code changed.

The future authenticated admin bridge must sign a complete immutable order payload, including the existing registration request, exact variant identity, expected current MRP, selling price and owner actor. The Apps Script verifies HMAC-SHA256, timestamp (120 seconds), current revocation epoch, exact TEST spreadsheet title and bound ID, actor and line schema. It rechecks authorization under the existing register lock, uses the ordinary catalogue/offer/delivery verifier and shared sequence and idempotency logic. Original MRP and selling price are preserved inside Items JSON with price source and staff actor. The legacy 21-column register is unchanged; the legacy Items MRP total column represents the selling subtotal for staff orders, so the admin detail display must distinguish the two before real use. Existing per-phone and global registration limits remain unchanged.

The server-only properties are STAFF_PRICE_TEST_ENABLED (absent/off by default), STAFF_PRICE_TEST_BRIDGE_KEY (private random 256-bit hex signing key), STAFF_PRICE_TEST_EPOCH (private random 128-bit hex revocation identifier), STAFF_PRICE_TEST_BOUND_ID (set by bindStaffPriceTest in the bound TEST script). Never set them in the production script, public site, GitHub, or client storage. Binding does not enable the feature. Disable by removing STAFF_PRICE_TEST_ENABLED; rotate epoch and signing key to revoke any outstanding signed requests.

Do NOT configure or deploy this yet. The next reviewed change must implement authenticated admin code management, credential verification with rate limiting, same-origin/cross-origin handoff that never discloses the signing key, and signing only the approved exact order. It must expose a clearly labelled staff price in the admin detail without editing the protected product editor, and verify TEST tracking and idempotency end-to-end. Then the owner can install the reviewed generated Code.gs in the existing TEST register project and enable TEST with separately scoped credentials. Production remains unsupported by this gate.

Rollback: leave switch off or remove it before reverting any deployed version; existing rows are not deleted, renumbered, or rewritten. The draft review preview can be abandoned without migration.
