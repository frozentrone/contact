# Contact Caller PWA v1.2.0

## Added
- Drag-following animated swipe carousel with adjacent previews
- Completion, attempted and remaining progress dashboard
- Pending-only filter and Next pending navigation
- Conservative Malaysia-aware telephone review and correction suggestions
- Explicit Google Sheets save for corrected numbers
- SMS and optional Map actions
- English and Simplified Chinese interface toggle
- Reduced-motion support
- Clear Google Sheets save status

## Preserved
Google OAuth, Google Picker, worksheet selection, flexible headings, required-field creation, detailed outcomes, WhatsApp, and `PWA_Call_Log`.

## Configuration
Keep the deployed Google API key in `config.js`. The browser key is public by design and must remain restricted to `https://frozentrone.github.io/*`, `https://docs.google.com/*`, Google Picker API and Google Drive API. Never place an OAuth client secret in this package.

## Deploy
Replace all files in the GitHub `contact` repository root. GitHub Pages URL: `https://frozentrone.github.io/contact/`. Because this release uses cache `contact-caller-v1.2.0`, reload twice after deployment or clear site data if an older interface remains.

## Verification
1. Sign in and select a spreadsheet and worksheet.
2. Approve missing fields.
3. Swipe with drag feedback and tap adjacent cards.
4. Test Pending only and Next pending.
5. Edit a number, review the suggestion, save, and verify the source cell.
6. Record an outcome and verify current-state columns and `PWA_Call_Log`.
7. Test Call, WhatsApp, SMS and Map where an address exists.
8. Toggle English/Chinese and Reduced Motion.
