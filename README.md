# Contact Caller PWA v1.0.1

Mobile-first contact cards backed by Google Sheets, with swipe navigation, click-to-call, WhatsApp click-to-chat, remarks, outcomes, an append-only activity log, offline caching and a pending-write queue.

## What is included

- Flexible header detection for names, telephone numbers and remarks
- Automatic creation of missing operational columns
- Multiple telephone numbers per contact
- `tel:` calling and `wa.me` messaging with editable templates
- Swipe, Previous/Next, search and status filters
- Dedicated `PWA_Call_Log` sheet
- Offline-first app shell and cached contacts
- Pending writes retained in local storage and retried when online
- Demo records when no backend URL is configured

## Google Apps Script setup

1. Open the target spreadsheet, then **Extensions > Apps Script**.
2. Replace `Code.gs` with `Code.gs` from this package.
3. In **Project Settings**, add Script Property `SPREADSHEET_ID` with the spreadsheet ID.
4. Optionally add `CONTACT_SHEET` with the tab name. Without it, the first tab other than `PWA_Call_Log` is used.
5. Deploy as a web app using a versioned deployment. Choose the access policy appropriate for your users and data.
6. Copy the `/exec` URL.
7. Host the PWA files over HTTPS. In the app, open **Settings**, paste the `/exec` URL, set the default country code, then save.

## Hosting

Upload the contents of this folder, excluding `Code.gs` and `appsscript.json` if preferred, to GitHub Pages, Cloudflare Pages or another HTTPS static host. All frontend paths are relative.

For local testing in PowerShell:

```powershell
cd .\contact-caller-pwa-v1.0.1
python -m http.server 8080
```

Open `http://localhost:8080`.

## Verification checklist

- [ ] App loads in demo mode before backend configuration
- [ ] Manifest and 192/512 icons load
- [ ] Service worker controls the page after reload
- [ ] Swipe and Previous/Next change contacts
- [ ] Call button opens the dialler
- [ ] WhatsApp button shows an editable message and opens `wa.me`
- [ ] Local numbers use the configured country code
- [ ] Missing required columns are appended without altering existing values
- [ ] A failed/no-answer call records date, outcome and remark
- [ ] `PWA_Call_Log` is created and receives activity rows
- [ ] Offline actions remain marked pending and sync after reconnection

## Security note

Customer names and telephone numbers are personal data. Do not deploy the Apps Script endpoint anonymously unless you have added a suitable authentication layer and accepted the exposure risk. The prototype deliberately keeps spreadsheet selection in Script Properties rather than in browser-controlled requests.

## Release 1.0.1

- Flattened all PWA, icon, documentation and Apps Script reference files into one directory.
- Updated manifest icon paths, service-worker cached paths, version metadata and cache name.
