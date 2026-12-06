# Contact Caller PWA v1.6.0

## Local-first session protection
- IndexedDB stores the selected spreadsheet, worksheet, contact list, current contact, search, Pending-only state and timestamps
- Resume previous session restores the exact active contact and filters without waiting for Google
- Remarks and outcomes are committed locally before Google writes
- Failed or unavailable Google writes enter a durable sync queue
- Contact row updates and `PWA_Call_Log` entries are queued separately
- Sync retries when the device comes online, after Google authorisation, or through Sync now
- Local status shows local-save time, pending-sync count and last Google sync
- Clear local session removes the cached session and queued changes

## Google authorisation
- The app first attempts a non-forced token request using `prompt: ''`
- It no longer forces account selection and consent on every reopen
- If Google requires interaction, cached contacts remain usable and the header shows Reconnect Google to sync
- Google access tokens are not stored in IndexedDB or localStorage

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in the package before upload. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.6.0`.
