# Contact Caller PWA v1.2.1

## Layout update
- Full-width contact card with no previous/next previews
- Compact header and menu button
- Search, pending filter, progress, activity, language, Google connection and preferences moved into a collapsible menu dialog
- Phone editor collapses behind Edit
- Outcome choices moved into a Log outcome dialog
- Map remains conditional on an address field
- Swipe navigation, Previous, Next pending and Next remain available

## Preserved
Google OAuth, Google Picker, worksheet selection, flexible headings, required-field creation, phone validation and correction, SMS, WhatsApp, call logging and `PWA_Call_Log`.

## Configuration
Insert the working restricted browser API key into `config.js`. The browser key is visible by design and must remain restricted to `https://frozentrone.github.io/*`, `https://docs.google.com/*`, Google Picker API and Google Drive API. Never include a client secret.

## Deploy
Replace all files in the GitHub `contact` repository root. The release uses cache `contact-caller-v1.2.1` and removes stale caches during activation. Reload twice after deployment or clear site data if an older interface remains.

## Verification
1. Sign in, choose a spreadsheet and worksheet, and load contacts.
2. Confirm the contact card fills the available width.
3. Swipe left/right and test Previous, Next pending and Next.
4. Open Menu and test search, pending filter, progress, activity, language and account controls.
5. Expand Edit, test a phone correction and verify the source Google Sheets cell.
6. Log each outcome and verify current-state columns and `PWA_Call_Log`.
7. Test Call, WhatsApp, SMS and conditional Map.
