# Phase 28A — shop payment review only

This is a generated Cloudflare REVIEW preview from the current public main code, not a production feature or a real receipt. Dedicated TEST branch remains untouched because it does not yet contain the current shop-mode implementation.

1. Wait for the draft PR's Cloudflare preview to finish. Open its preview origin at `/cart-payment-review.html`.
2. In Offer Code enter **STAFF-23456789**, a public fictional code, not the real rotating staff authorization. Change a sample selling price and optionally apply an existing sample offer. No real credentials or customer details.
3. Choose pickup (or the fictional delivery village/PIN 123456); enter TEST STAFF and 9000000000. Continue to final bill.
4. Choose full payment, partial payment, or unpaid. Enter the cash, UPI and/or bank amounts. Total and balance use integer paise, including the existing discount and quoted delivery charge. Invalid/excess payments cannot be exported as a payment summary.
5. Optional note (180 characters); the separate **Print note on bill** checkbox starts unchecked. Notes are only in page memory; no customer contact, order payload, ledger, storage or WhatsApp receives them. Changing the order or leaving the final step resets the draft.
6. Register the fictional estimate in the existing local demo register. Print or save its PDF. Only a valid sample payment summary is included, with the note only when opted in. The existing estimate disclaimer remains and the summary states it is not a receipt. Try toggling the checkbox off and printing again.
7. **Send bill / बिल भेजें** appears after sample registration. The number is derived from the customer details. Choose PDF or JPG; all pages use the same bill renderer. Then tap Share file and choose the recipient in the phone's native sharing interface, or download individual files. Editing the bill/print-note choice invalidates previously prepared files. No real WhatsApp link is active in TEST. In a future authorized production step, the exact customer number can open a chat, but a file must be attached manually (or use native file sharing and choose a recipient). No paid API is needed for that manual workflow.
8. In the ordinary `/cart-review.html` flow the payment panel is unavailable, and production output contains no payment-review assets.

## Next phase (28B)

Requires audited integration with the existing private Payments ledger: actual confirmed-order amount from server, owner authorization, an idempotent append-only collection operation (not automatic completion), multiple methods and outstanding balance, private note metadata and explicit customer-print opt-in. Do not treat this fictional preview as proof of real payment or send the sample code to production. No gateway or additional paid service is used by this preview. Production activation and deployment are not part of this PR.

Rollback: close draft or revert its commit; no spreadsheet, server or production data migration.

## Phase 28C — integrated staff sale (review first)

Open /cart-sale-review.html on the new Cloudflare PR preview, use the fictional code STAFF-23456789, sample customer and pickup, and select a payment after price/offer adjustment. Confirm the sale explicitly; the mock server acknowledges exact total, paid and balance. Print or prepare PDF/JPG only after acknowledgement. Toggle the optional print note; old prepared files are invalidated. Test ordinary /cart-review.html separately; no payment tools there. This new sample performs no live writes or customer messaging. Real end-to-end payment, browser/native sharing and hosting checks remain distinct from automated tests.

Production build remains unchanged unless the additional production-only Cloudflare build variable VE_STAFF_SALE_PAYMENT_LIVE exactly equals ENABLE STAFF SALE PAYMENT (existing LIVE and CI main gates also required). Runtime additionally requires authorized staff unlock and server payment capability. Companion admin PR #38 contains the guarded confirmation and ledger acknowledgement. Follow its docs/STAFF-INITIAL-PAYMENTS.md for safe merge, backup, existing script deployment, disabled verification, explicit activation and rollback. Do not enable during preview. No new keys or sheets; ordinary checkout stays unchanged. For interrupted checkout, retry the same sale without changing amounts or inspect Orders and Payments before creating a new bill. Reload loses the in-memory receipt acknowledgement. Notes are printed only when opted in; native sharing requires choosing the recipient, and exact-number WhatsApp chat requires manually attaching the file.
