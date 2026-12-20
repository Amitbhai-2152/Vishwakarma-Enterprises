# Phase 8B — Safe rollout (do not deploy to production until approved)
This revision uses the existing 21-column Estimate Register, script properties,
public acknowledgement, and WhatsApp flow. No migration, additional tabs,
reset, account, secret, or new paid service is required.
 
## TEST first
1. Review the pull request. Open the existing **Estimate Register TEST** Apps Script project (not Orders or Tracking).
2. Save a private copy of its existing Code.gs. Replace only that file with the generated Code.gs in this branch. Do not change spreadsheet bindings, run setupRegister, or reset counters.
3. Save, then use Deploy > Manage deployments > edit the existing **TEST** deployment > New version > Deploy. Confirm the same TEST URL and account.
4. Use a controlled TEST-only client with fictional contact data to send 3 new estimates using the same mobile within five minutes. Confirm three sequential numbers, then a fourth distinct registration is denied without a row or new number. Check that an exact retry of a previous request succeeds without a new row. Test a different fictional mobile.
5. Confirm existing rows, Order Activity, and Tracking Access are unchanged. Try again after five minutes (subject to hourly and daily limits).
6. Do not submit fictional orders to the production endpoint or send actual WhatsApp messages during testing.

## Production (only after explicit approval)
Back up existing Code.gs; use the existing production Estimate Register project
and update the existing deployment to a new version. Keep the URL, binding,
properties and rows unchanged. Do not create a second project against the same
spreadsheet, do not run setupRegister, and do not replace Orders/Tracking code.
Update the deployment only after TEST verification. Rollback is selecting the
previous working version in Manage deployments. The public frontend can handle
RATE_LIMIT from either version without schema changes.

## Policy
Limits apply to *new accepted estimates*, atomically with the existing append
operation. Exact retries are acknowledged even after a limit has been reached.
3 per mobile / rolling 5 minutes; 8 per mobile / rolling hour; 20 per mobile /
IST calendar day; 30 global / rolling 5 minutes; 300 global / IST calendar
day. Requests rejected by the existing precheck do not fetch catalogue data or
consume new numbers. A genuine high-volume customer can contact the shop.
No proof of identity or strong bot protection is provided; a determined
attacker may rotate numbers or exhaust platform quotas. All orders remain
UNCONFIRMED until staff confirms them. Do not dispatch based on submission alone.
For stronger protection, consider a server-verified challenge/gateway
with its own abuse controls; no client-side secret.

## PWA
The worker scopes its cache to the project URL. It stores only the offline
notice and a small fixed list of public branding images, not cart/track pages,
product pricing, offers, JavaScript, or personal data. It never queues orders.
It does not delete unrelated or pre-existing unscoped cache names. An offline
navigation shows a bilingual reconnect page. A preview is not the installed
production app; verify installation after approved deployment on a real phone.
