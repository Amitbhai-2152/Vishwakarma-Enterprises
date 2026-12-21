# Optional pickup address — safe deployment

This follow-up adds an optional address to store pickup without introducing new columns. Keep the established **Delivery address** header unchanged: it is the internal existing address slot for both methods. No spreadsheet ID, script properties, API keys, restriction settings, tracking or complaint scripts need editing. No automatic delivery charges are enabled.

## TEST first

1. Open the existing **TEST Estimate Register** Apps Script project (not its tracking/orders/complaints project). Check that its existing bound spreadsheet and mode are TEST. Save a copy of current Code.gs privately for recovery; keep the existing script properties.
2. Replace only the generated Code.gs with the entire reviewed [Code.gs](apps-script/Code.gs). Save. Do not add duplicated functions to another script file. No setup/migration function is required.
3. Deploy > Manage deployments > edit the existing TEST web app deployment > New version > Deploy. Preserve the existing URL, access options and spreadsheet binding. Do not create a new endpoint.
4. On the dedicated TEST customer website use fictional details. Test pickup with optional address, pickup without it, and home delivery with the same required fields. Check the existing address column and TEST admin order details. Confirm exactly one row per new order, retries do not duplicate, and tracking opens. No real WhatsApp traffic.
5. If tests pass, repeat steps 1–3 for the existing **PRODUCTION Estimate Register** script only, verifying its existing mode/binding is PRODUCTION. Then review/merge the public and admin UI PRs. Old clients remain compatible with the new register.

## Safety
A nonempty pickup address is sent as version 2 (not used for existing pickup orders without an address). An older register rejects v2 before any row is written rather than silently losing the address. The new register acknowledges persisted v2 requests with a pickupAddressSaved flag while maintaining the existing v1 tracking proof. Only the existing address cell is used, protected by the existing literal-cell escaping. Existing requests with no pickup address retain byte-identical canonical version 1 requests.

Revert UI changes independently if necessary. After any v2 order exists, do not downgrade the register to a version that cannot acknowledge its exact retry; retain the v2-compatible server logic. Do not delete any Sheet rows or change sequence counters. If an actual deployment fails, stop, use the existing URLs/bindings and inspect the failure before proceeding.

Local tests mock Google services; owner live TEST and deployment checks are required. 
