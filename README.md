# Contact Caller PWA v1.7.0

## Local-copy removal
- Removed the v1.6 IndexedDB contact cache
- Removed Resume previous session and Start fresh
- Removed local-first remark and outcome queues
- Removed Reconnect Google and sync strip
- Removed Local data, Sync now and Clear local session controls
- Remarks and outcomes write directly to Google Sheets
- Google authentication is required after the PWA process is closed
- Access tokens remain memory-only

## Retained
- Google initialisation timing fix and diagnostics
- Selected spreadsheet and worksheet preference
- Change worksheet and Change Google Sheet menu actions
- Compact contact card with no swipe navigation
- Previous, Next pending, Next and Go to contact navigation
- Search and pending-only filtering
- In-field Save remark control
- Scheduled follow-up handling
- Detailed call log
- Refresh app and Clear cache and reload
- Visible version information

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.7.0`.
