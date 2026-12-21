# Optional app install and update test

The app uses the existing HTTPS public website. No separate app server, account, or store listing is required. There is no automatic install popup and no install promotion inside cart or tracking. An installed app always needs internet for live prices, orders and tracking.

## Preview
- Check the uploaded business-logo-original.png is preserved on the button and launcher icons, including a maskable launcher crop and the 180px Apple touch icon. Existing installations may retain the previous launcher artwork until the browser refreshes it; a fresh install should show the new artwork.
- Open the deploy preview on a Chromium Android browser that supports installation. The button is marked as a test-only app outside the canonical public origin.
- Verify the compact homepage install button and footer link in Hindi and English at phone and desktop widths.
- Tap the button to open browser instructions or the native prompt. Close instructions, verify the compact button remains, and check the footer link scrolls back to it.
- Tap Install app only when ready; cancel once and retry via the browser menu if needed. On browsers without a native prompt, check the manual instructions.
- Verify native installation, launcher icon, launch URL, standalone display and hidden install marketing. Remove the preview installation before testing production.
- Navigate products, product detail, cart and tracking. Do not submit real orders or tracking credentials in preview.
- Disconnect internet, navigate to another page and verify the offline reconnect message. Restore internet and retry.
- Change only a harmless public fixture on an isolated deployment, reopen/navigate with internet, and verify new assets/content without reinstalling. Check retained cart and in-progress checkout fields; never auto-reload while the user is filling a form.
- Check that CacheStorage contains only the offline fallback and fixed branding images, not live prices, offers, checkout pages, tracking data or order requests.

## Automated checks
Run `node tests/pwa-install.mjs`, `node tests/pwa-safety.mjs` and `node tests/public-catalogue-smoke.mjs`.
These mock the browser prompt and worker APIs; native Android/iOS installation and update behaviour require the real-device check above.

## Release
Review the branch and test before merging. The canonical website must use HTTPS at the existing GitHub Pages origin. The existing register and tracking production restrictions, product catalogue endpoint and cart storage are unchanged.
