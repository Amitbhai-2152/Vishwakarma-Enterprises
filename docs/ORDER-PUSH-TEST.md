# Phase 17A — TEST order-notification consent foundation

This is backend-only, disabled by default. No automatic customer status notifications, customer UI, changes to the public release marker or production sender are included. The existing OneSignal marketing integration stays untouched.

## Consent protocol

The existing standalone TEST tracking script validates the tracking token, expiry, exact TEST spreadsheet name, source binding, valid order state and rate limits. Public reference alone is not authorization. Once the owner has bound a dedicated TEST OneSignal app and enabled the explicit switch:

- POST `{version:1,action:"push_begin",token,subscriptionId}` as text/plain to the existing TEST tracking endpoint. Valid server-issued subscription UUIDs only, never local placeholders. Begin reserves a private row and sends one generic five-minute device challenge to that exact subscription. Provider calls run outside the tracking lock; never send when reservation fails. No order details or private link are included in provider payloads.
- POST `{version:1,action:"push_confirm",token,subscriptionId,code}` to activate the binding. The eight lowercase hex characters are delivered on the receiving device, not returned to the browser endpoint or stored as plaintext. HMAC protects the stored digest; four failed attempts expire the challenge for that window. One active device per order in this first iteration. Replacing it requires stopping the old binding using the private order link.
- POST `{version:1,action:"push_status",token,subscriptionId}` checks only that order/device; no subscription IDs or order records in the response.
- POST `{version:1,action:"push_stop",token}` revokes the order's binding and clears its subscription ID/challenge digest even with the sending switch disabled. Existing tracking and general marketing consent are independent.

Existing enrol/lookup responses are unchanged. Invalid, expired, revoked, mismatched and terminal orders cannot create new bindings. Future senders must re-validate active tracking and consent at dispatch, obey opt-out and current status, implement a private idempotent outbox, and never use this table alone as authority. No such sender exists in 17A.

## TEST-only setup (owner-controlled, after review)

1. Keep production unchanged; do not merge the TEST branch into main. Keep the existing TEST Tracking script and deployment, and back up its current source privately.
2. In that **existing standalone TEST Tracking Apps Script project**, add `OrderPushTest.gs` and update `Tracking.gs` from this reviewed change. Do not paste into the register or admin Orders script. Run `setupOrderPushTest` once under your own account. It uses the already-bound TEST register and creates only the private `Order Push TEST` tab if needed; never overwrite an incompatible tab or alter the existing estimate, activity or tracking tabs. Leave the activation switch unset. Update the existing TEST web app deployment only after reviewing the two files together (same deployment URL). Verify ordinary tracking works.
3. Before real linking in 17B, create/configure a separate no-cost OneSignal web app for the exact TEST Netlify origin. Both currently connected production apps are forbidden by ID. Confirm free plan and no paid trial/payment details. Do not use either production app or its key. The app may be bound only once; any future app migration needs reviewed code and records.
4. Set `ORDER_PUSH_TEST_APP_ID` and `ORDER_PUSH_TEST_REST_KEY` in **TEST Tracking Apps Script → Project Settings → Script Properties**, privately. Do not paste keys into chat or source. Leave `ORDER_PUSH_TEST_ENABLE` unset; run `bindOrderPushTestApp` only after checking the app name and exact site origin. This binds app ID and leaves sending off. The script refuses app changes, known production app IDs and wrong spreadsheet.
5. Do not enable real sends in Phase 17A. After the Phase 17B customer consent UI and separately authorized targeted TEST verification are ready, set the explicit switch `ORDER_PUSH_TEST_ENABLE` to `ENABLE TEST ORDER DEVICE LINKING`. Unset it immediately for shutdown. No paid Journeys, SMS, subscriptions or added paid services are used. Test cap: three reserved challenges in any rolling 15-minute window per script, one pending challenge per order per five minutes; a failed/uncertain send is never automatically retried. A pending challenge does not guarantee delivery.

The only new data tab contains public reference, existing tracking token **hash**, provisioned subscription ID, consent state, challenge ID/digest, timestamps, and attempt count. Never share/export it publicly. Access should remain limited to the private TEST register. As part of Phase 17C, establish retention/terminal cleanup and a send log before enabling automatic dispatch. OneSignal sees only the target device ID, generic verification code, TEST-only link, and message metadata.

## Verification and rollback

Run `node tests/tracking-test.mjs` (mock provider; no network or live sends). Verify existing tracking, exact TEST environment, opt-out, device challenge, expiry, limits, invalid credentials and no source-row changes. UI/live verification requires a separate TEST OneSignal app and explicit authorization.

To disable: remove `ORDER_PUSH_TEST_ENABLE`. To fully roll back: restore the previous TEST Tracking script version and redeploy the same URL; leave the private consent table intact but inactive. Never delete tracking access or order data. No production migration.
