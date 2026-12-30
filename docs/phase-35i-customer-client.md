# Phase 35I — real customer FID consent client (disabled review)

The owner reported successful FID registration, ownership proof and withdrawal in the isolated pilot. This change is a real customer-client implementation, not another pilot. It deliberately cannot operate in this review: public configuration is null and the production build excludes every new client asset. No credentials, Firebase app IDs or customer identifiers are committed.

- Explicit opt-in before the browser notification prompt; then Turnstile, reservation, SDK 13.5.1 FID registration and pending-verification status. No legacy token fallback. The local capability is random; only capability, intent and reservation timestamp are stored by the application. The SDK may independently store its own state.
- Separate worker at /push/firebase/. Existing root PWA, OneSignal and order notifications are not edited. Offline or ambiguous withdrawal retains the off intent; server revocation and Firebase SDK unsubscribe are separate outcomes. This is not a guarantee of deletion of every provider-side record.
- No enrollment eligibility, proof claim, or customer send exists in this client. A pending result is not verification. No automatic send, no production link, no automatic registration, and no public configuration in this review.
- Next: coordinate the actual customer backend proof, recipient authorization, opt-out race handling, production-origin challenge, service-worker/SDK compatibility, CSP, live delivery and coexistence tests. Assign and validate a dedicated customer Firebase web app, restricted sender secret and release configuration only after these pass. Review privacy copy and deployment paths before activation. Do not merge or deploy this draft as a customer launch, and do not change OneSignal.

Local tests are mocked/no-network. Real browser and backend compatibility are still unverified.
