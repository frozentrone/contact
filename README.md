# Contact Caller PWA v1.2.2

Installable, mobile-first PWA for Google Sheets contact calling and communication logging.

## v1.2.2 changes
- Icon-led Call, WhatsApp, SMS and conditional Map actions
- Four one-tap, icon-led outcome controls visible on every contact card
- Latest status, latest attempt date/time and attempt count shown by default
- Per-contact detailed log collapsed by default
- Detailed log loads `PWA_Call_Log` on demand and shows newest events first
- History entries show date/time, channel, action/outcome, number and remark
- Call, WhatsApp and SMS opening actions are logged
- Full-width contact-first layout retained

## PWA packaging
- `manifest.webmanifest` with 192px and 512px maskable icons
- Offline fallback page
- Service worker cache `contact-caller-v1.2.2`
- Automatic stale-cache removal during activation
- Relative paths for `https://frozentrone.github.io/contact/`

## Configuration
Insert the working restricted browser API key in `config.js`. The browser key is public by design and must remain restricted to `https://frozentrone.github.io/*`, `https://docs.google.com/*`, Google Picker API and Google Drive API. Never include a client secret.

## Deploy
Replace every file in the GitHub `contact` repository root. Reload twice after GitHub Pages deploys, or clear site data if an older service worker remains.

## Verification
1. Install from Android browser and launch from the app icon.
2. Select a spreadsheet and load contacts.
3. Test icon actions for Call, WhatsApp and SMS.
4. Log all four outcomes and verify the source row and `PWA_Call_Log`.
5. Confirm the latest status is visible while detailed history starts collapsed.
6. Expand detailed history and verify dates, times, channels, outcomes, numbers and remarks.
7. Change contacts and confirm the history collapses.
8. Test offline launch and reconnection.
