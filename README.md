# Contact Caller PWA v2.4.0

Local-workbook release:
- Creates an IndexedDB copy of the selected workbook/worksheet, contacts and both history logs.
- Loads call and lead-status history once during workbook synchronisation; browsing history no longer rereads the full logs per contact.
- Stores local contact changes immediately through the existing in-memory model and snapshots them to IndexedDB.
- Queues failed/offline/HTTP 429 and server-error write requests in IndexedDB.
- Retries queued writes when the user selects Sync now or the device returns online.
- Can restore the last local workbook copy if the initial Google Sheets read fails.
- Adds Sync now, pending-change status and Refresh local copy controls to the menu.
- Keeps Google Sheets as the cloud master while the local copy drives browsing and history display.
