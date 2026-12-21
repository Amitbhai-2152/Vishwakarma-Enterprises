# Phase 11A.2 — catalogue availability (draft, not production)
The public configuration is data/catalogue-controls.json (schemaVersion 1, mrpMode inquire/disable/hide). There are no credentials or customer details in that JSON. This branch uses disable solely for preview. No admin product data is rewritten. Do not merge yet.
- inquire: existing pending-price estimate requests allowed; direct shop enquiries remain available.
- disable: unpriced variants remain visible but cannot enter new orders; existing carts are rechecked.
- hide: unpriced variant buttons are omitted; products with no priced variant are omitted from catalogue; original variant arrays never reindex.
- An exact retry of an already registered order remains acknowledged after policy changes; it creates no new row.
- The server fetches the fixed main-branch JSON and verifies independently of customer data. Failure to load or invalid configuration blocks new registrations. The generated Apps Script must be deployed separately; the code in GitHub does not update a running Apps Script.
- To test the new server before main is merged, set script property CATALOGUE_CONTROLS_TEST to true ONLY in the existing bound TEST register project, then install the generated Code.gs and deploy a new TEST version. The adapter validates the exact TEST spreadsheet name and uses the fixed phase11a2 branch. Do not use this property in production. Do not run setupRegister against a different spreadsheet, reset counters, or delete rows.
- Rollout later: change the branch initial mode to inquire first, publish the main JSON, confirm it loads, deploy production Apps Script, verify clients and server, then allow authenticated admin publishing of the selected mode. Do not pick hide until the catalogue has prices.
- Public preview: inspect catalogue and cart only; don't send WhatsApp enquiries or real orders from previews.
- Tests: node tests/catalogue-controls.mjs; node tests/register-smoke.mjs; node scripts/build-register.mjs --check.
- Live TEST deployment and mobile browser inspection are separate acceptance gates. Admin control publishing remains unimplemented until the authenticated settings stage.
