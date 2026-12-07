# Contact Caller PWA v2.3.3

- Fixes the combined activity log closing and appearing cleared for subsequent contacts after selecting Not interested.
- If the activity log is open, it remains open while navigating and automatically loads the newly displayed contact's history.
- Invalidates any previous in-flight history request before loading the next contact.
- Corrects Next and Previous navigation after a status-changed contact is pinned outside the active filter, avoiding skipped contacts.
- No log rows are deleted when selecting Not interested.
