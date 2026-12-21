# Phase 12A.2 — Delivery contact fields

## Scope
Home delivery requires a village name, a six-digit PIN and the remaining delivery address. Pickup clears and hides these fields. The PIN accepts Hindi and ASCII digits and is normalized to ASCII; this is format validation, not a location lookup. Village names are typed manually until an approved delivery directory exists.

Existing contact validation, product/price verification, order registration, private numbering, public reference, offers and tracking remain in place. Village, PIN and address are combined in the existing address field (maximum 280 characters), including on the estimate and WhatsApp message. No new spreadsheet columns, register schema changes, server deployment or secrets are required. The server still accepts the existing address schema; it does not independently enforce the new separate village/PIN fields yet. Delivery charges remain pending shop confirmation. No villages or fees have been invented.

An unchanged legacy registered or in-flight order can resume from its existing tab session using its original address/fingerprint. If that session is lost, customers should use the existing order reference to contact the shop instead of creating a duplicate. Editing a legacy delivery requires the new fields.

## Verification and release
- Run `node tests/delivery-contact.mjs` for normalization, pickup clearing, validation, address bounds, legacy retry and checkout wiring.
- Run existing public catalogue checks on the production review branch. Check the dedicated TEST checkout before merging.
- TEST site: https://vishwakarma-enterprises-test.netlify.app/cart.html . Use fictional details only. Choose home delivery, check that missing or malformed PIN is rejected, then use valid fictional fields to review and register a TEST order. Confirm the village/PIN/address appear together on the estimate and in the existing TEST register address column. Switch to pickup and confirm no address is submitted. Check narrow mobile width.
- Admin companion draft: https://github.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin/pull/19 . No product editor modification and no automatic fee publication.
- Rollback: revert the reviewed PR or the separate TEST-only commit on its own branch; no external schema rollback is needed. Never merge the dedicated TEST branch into main.
