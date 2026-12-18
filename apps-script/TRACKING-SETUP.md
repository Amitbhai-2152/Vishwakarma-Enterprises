# Vishwakarma Enterprises — Phase 7B (TEST only)

For Phase 7E production setup, use [TRACKING-PRODUCTION-SETUP.md](TRACKING-PRODUCTION-SETUP.md) instead. Do not reuse this TEST script or its deployment.

**Do not merge this draft or connect the public checkout yet.** This does not
replace either existing Apps Script project. It reads the existing TEST Estimate
Register and Order Activity tabs, and can write only to a new Tracking Access tab.

## One-time TEST setup

1. Open [script.google.com](https://script.google.com/home) and choose **New project**.
   Name it **Vishwakarma Tracking – TEST**. Do not open or replace the existing
   estimate register or order management script.
2. Open [Tracking.gs](Tracking.gs) in the GitHub branch, use the file's copy/raw
   control, and paste its entire contents into the new project's `Code.gs`.
   Save.
3. In the new Apps Script project, click **Project Settings** (gear). Under
   **Script Properties**, add the following property and save:

   | Property | Value |
   |---|---|
   | TRACKING_TEST_SHEET_ID | ID of your existing TEST spreadsheet (between `/d/` and `/edit` in its URL) |

   The spreadsheet's title must be exactly
   **Vishwakarma Enterprises – Estimate Register (TEST)**. Its Estimate Register
   and Order Activity tabs must already exist with their original headings,
   including the two hidden register columns. Never make the sheet public.
   Do not share the spreadsheet ID or any key in chat.
4. Return to the code editor. Select **setupTracking** in the function dropdown,
   click **Run**, and review the requested Google spreadsheet access permissions.
   Expect: `PASS: TEST Tracking Access ready. Existing Estimate Register and Order Activity were not modified.`
   The new tab `Tracking Access` will have seven headings and no rows. Switch back
   to the TEST spreadsheet and refresh. The two existing tabs must still be there.
   If setup reports a schema or configuration error, stop and report the error;
   do not delete, rename or fix existing source tabs. Rerunning successful setup
   preserves existing rows.
5. Only after Step 4 passes: **Deploy → New deployment → Web app**.
   Execute as **Me**; Who has access **Anyone** (no customer Google account).
   Share only the new web app's `https://script.google.com/macros/s/.../exec` URL.
   This is a TEST-only endpoint, not a production deployment. Do not publish
   the spreadsheet itself. The public web app does not provide a list or
   access to the spreadsheet and will require an opaque proof or bearer token
   for each non-health request.

   Open the web app URL in your browser. Expect the health response:
   `{"ok":true,"service":"order-tracking","version":1,"mode":"TEST"}`.
   This confirms the deployment is reachable, not that live tracking works.
   Optionally run **verifyTrackingSetup** to recheck local configuration; it
   does not create test orders or read private data rows.

## Tracking contract (for Phase 7C; not connected yet)

- POST JSON as `text/plain;charset=UTF-8` over HTTPS, `credentials: omit`,
  `redirect: follow`, no query-string credentials. The endpoint returns JSON;
  always check `ok`, `version: 1`, and `mode: "TEST"`, not just HTTP status.
- Only after verified registration, enrol with the exact original 32 lowercase
  hex request ID and public reference, plus the SHA-256 hash (64 lowercase hex)
  of a *separate* 32-byte cryptographically random token generated on-device.
  Send `{version:1, action:"enrol", reference, requestId, tokenHash}`.
  Retry using the exact same credentials/token; do not generate a new token
  after a timeout. The service never returns or stores the raw token.
- Lookup: `{version:1, action:"lookup", token}` where the token is 64 lowercase
  hex characters. The service hashes it and returns only reference, method,
  status, registered/updated timestamps, actual milestone statuses/timestamps,
  expiry and confirmed paise values (or null for unconfirmed/cancelled). No
  customer names, phone numbers, addresses, order items, private estimate
  numbers, internal notes, original proof or token hashes are returned.
- Identical small `UNAVAILABLE` error for invalid, missing, expired, wrong,
  revoked or conflicting credentials. `RETRY` for busy, temporary, quota or
  schema errors. No exception strings or data are logged by this script.
- Proposed 90-day access from issuance and seven-day first-enrolment period
  from registration; final production policy is subject to owner approval.
  Same-order retry does not extend expiry. Each row binds the token to the
  original registration using a separate derived binding hash, so replacement
  of the register row cannot accidentally redirect access to someone else.
- Client must keep the bearer token private and store it before enrolment so
  lost acknowledgements cannot strand an order. Use a dedicated tracking page
  URL fragment, never a query parameter, and clear the fragment after reading
  where appropriate. Never include the secret automatically in WhatsApp
  messages, receipts, analytics or logs. Anyone possessing the secret can see
  the limited status; it is not proof of personal identity. Avoid loading
  third-party scripts on the tracking page. A failed tracking enrolment must
  never block successful WhatsApp checkout.
- No remote revoke or reset action. For TEST owner revocation, add
  `TRACKING_REVOKE_REFERENCE` under Script Properties with the order's public
  reference, then run **revokeTracking** in the script editor. It marks only
  that entry REVOKED, records the date, and removes the temporary property.
  Revocation is idempotent. Keep expired/revoked rows (and do not manually
  change state to ACTIVE). Deleting a row could allow the original proof to
  claim a different token within the enrolment window. Verified owner-assisted
  replacement is a future feature; a lost/revoked link cannot self-reset.

## Boundaries and verification

- TEST spreadsheet name and bound spreadsheet ID checked on each non-health
  request. No production mode in this script. Do not deploy a second tracking
  project against the same sheet: a script lock coordinates only one project.
- Setup adds one seven-column access tab (no copied personal data). Tracking
  appends only its own rows, or revokes one access row; existing source tabs,
  register numbering, products, checkout and admin code are read-only/unchanged.
- Exact scoped lookups; only columns A-D/H/R/T of the register and A-H of matching
  activity rows are read (plus headings). Status chronology/revisions/transitions,
  confirmed integer amounts and fee rules are validated.
- Throttling: best-effort per-credential and global minute-window counters,
  90 total / 12 per credential per minute, serialized under a script lock.
  Apps Script cache may evict counters; quota exhaustion or flooding remains a
  service-availability risk; not a hardened high-volume WAF. Before production
  evaluate a rate-limited relay and separate TEST / PROD origins and deployments.
- Automated tests use a mocked SpreadsheetApp, LockService, CacheService and
  Utilities with fictional data, not Google. The code must still be verified in
  the owner's TEST web app before live checkout integration.
  Run from repo root: `node tests/tracking-test.mjs`.
- Relevant documentation: [Apps Script locks](https://developers.google.com/apps-script/reference/lock/lock),
  [Utilities digest](https://developers.google.com/apps-script/reference/utilities/utilities),
  [TextFinder](https://developers.google.com/apps-script/reference/spreadsheet/text-finder),
  [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas),
  [OWASP principles for random secret URL tokens](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
  (the account-recovery guide's token principles are adapted here for reusable status links).
