# Contact Caller PWA v2.5.0

Strict local-first synchronisation release:
- During normal use, Call Outcome, Lead Status, remarks, follow-ups, phone edits and logs are stored locally and queued in IndexedDB.
- Ordinary contact navigation and history browsing perform no Google Sheets reads.
- Ordinary data changes perform no immediate Google Sheets writes.
- `Sync now` uploads queued writes, then refreshes both remote logs and the local snapshot.
- Selecting/loading a workbook or explicitly choosing Refresh local copy performs a controlled remote synchronisation.
- Automatic online reconnection no longer starts a background sync.
- Repeated non-append updates to the same API path are consolidated in the local queue; append-only log entries remain separate.
- The UI reports `Local · pending sync` until Google confirms the queued changes.
