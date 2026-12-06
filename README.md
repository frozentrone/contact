# Contact Caller PWA v1.1.0

Direct Google sign-in, Google Picker spreadsheet selection, worksheet selection, swipeable contact cards, calls, WhatsApp click-to-chat, remarks and append-only activity logging.

## Configure before deployment

Open `config.js` and replace:

```text
PASTE_REPLACEMENT_API_KEY_HERE
```

with the replacement, website-restricted Google API key. Do not add a client secret.

The OAuth client ID, project number and production URL are already configured for:

```text
https://frozentrone.github.io/contact/
```

## Google Cloud requirements

- Google Sheets API enabled
- Google Drive API enabled
- Google Picker API enabled
- OAuth Web client authorised for `https://frozentrone.github.io`
- API key allowed for `https://frozentrone.github.io/*` and `https://docs.google.com/*`
- API key restricted to Google Picker API and Google Drive API
- `drive.file` scope configured
- Testing account included as an OAuth test user

## Deploy

Upload all files in this directory to the root of the `contact` GitHub repository, enable GitHub Pages from the `main` branch root, then open:

```text
https://frozentrone.github.io/contact/
```

## Test workflow

1. Tap **Sign in with Google**.
2. Select the configured test account and approve access.
3. Tap **Choose Google Sheet**.
4. Select a spreadsheet in Google Picker.
5. Select the worksheet tab containing contacts.
6. Tap **Load contacts**.
7. Approve creation of missing operational fields.
8. Test swipe, call, WhatsApp and call-outcome logging.
9. Confirm `PWA_Call_Log` was created in the selected spreadsheet.

## Expected headings

The importer recognises common variants of customer/name, phone/mobile/telephone and remark/notes/comment headings. It appends missing operational columns only after confirmation.

## Release 1.1.0

- Replaced fixed Apps Script backend with direct per-user Google OAuth access.
- Added Google Picker spreadsheet selection and worksheet-tab selection.
- Added reconnect, change-sheet and disconnect controls.
- Added direct Sheets API reads, updates and `PWA_Call_Log` appends.
- Added `config.js` for the private replacement key insertion step.
- New service-worker cache `contact-caller-v1.1.0`, with stale-cache cleanup.
