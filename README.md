# Contact Caller PWA v2.1.0

- Call Outcome and Lead Status remain independent.
- Every Lead Status change requires confirmation and can include an optional note.
- Lead changes append to `PWA_Lead_Status_Log` with previous/new status, timestamp, note and agent name.
- Detailed history has Calls and Lead status tabs.
- Main menu includes protected Clear all statuses. Type RESET to confirm.
- Reset clears contact tracking fields but retains Contact IDs and both history logs.
- Reset writes one administrative audit entry rather than flooding the log.
