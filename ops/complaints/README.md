# Private complaint desk (TEST first)

This is separate from the website, estimate register, order activity and tracking. It uses a private Google Sheets-bound script: no web app deployment, API key, customer login, or connection to the admin products page. Use desktop Google Sheets for the sidebar; the mobile Sheets app does not provide the same custom sidebar workflow. Only the owner/trusted authorized shop staff should have access. **Never share the spreadsheet publicly or put actual complaints in GitHub.**

## Setup (one time)
1. Create a **new blank** Google spreadsheet. Name it exactly `Vishwakarma Enterprises – Customer Complaints (TEST)` (copy the name, including the dash). Keep sharing Restricted.
2. In that spreadsheet choose **Extensions → Apps Script**. Paste the entire **Code.gs** file into Code.gs (replace the default sample function).
3. Click **+ → HTML** and name it **Desk**. Replace its contents with the entire **Desk.html** file. Save.
4. Choose `setupComplaintRegister` in the Run dropdown. Run once, authorize the current spreadsheet access, then return to Sheets and refresh. Do not click Deploy. Do not paste this code in your existing estimate or order Apps Script projects.
5. Choose **Complaints → Open complaint desk**. It appears on the right. Re-running setup preserves existing data; the script refuses any nonblank spreadsheet it has not configured.

## Test (fictional data only)
- Add a fictional complaint (for example Demo Customer, contact 0000000000, reference VE-DEMO, Wrong pipe size).
- Verify VE-C00001, correct received time and acknowledgement deadline 48 hours later, resolution deadline one calendar month later (month-end clamped). Add another fictional complaint: VE-C00002.
- Copy the recorded complaint text; do not send to a real person. In TEST, simulate sending; tick the checkbox, mark acknowledged, enter test resolution and mark resolved. Verify final status and timestamps in the sheet. Find the closed reference using the search field.
- Reload and verify the rows remain. Re-run setup and verify no data changes.
- If verified, create a separate new blank spreadsheet named exactly `Vishwakarma Enterprises – Customer Complaints` and repeat installation. Do not reuse the TEST sheet or fake rows. No deployment needed.

## Daily process
Record the actual time the complaint first arrived (IST), customer contact and issue; include an order reference when available. Save to obtain the reference. Copy the recorded complaint and send it using the existing shop WhatsApp/email (customer's actual contact only); mark acknowledged only after sending. Respond within 48 hours, resolve within one month, record the outcome after telling the customer. Use overdue count and recent open list; search by exact reference to access resolved records. Check the register daily: it does not send automatic reminders or messages. Verify overdue cases manually and escalate to the proprietor promptly. The proprietor remains the complaint officer. Do not edit the generated headings, IDs, sequence or status cells; use the sidebar. Review unnecessary records periodically and delete only in accordance with business/legal retention requirements. If you must archive or delete records, maintain a restricted backup and do not reset the sequence.

## Preview and test limits
Open Desk.html on the preview branch for a fictional in-memory demonstration only; data disappears on reload and demo dates are illustrative. Real records persist only when installed in a private bound spreadsheet. The Node test uses a mocked Sheets service for logic checks; actual Google authorization, schema creation, lock behavior and formula-safe cell storage need the TEST installation. No third-party trackers, fonts or network calls in Desk.html. Copying does not send any customer data. No complaint records on the public website. This tool helps implement the stated complaint process; it is not legal compliance certification.
