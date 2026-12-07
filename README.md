# Contact Caller PWA v2.3.0

Reliability and maintainability release:
- Escapes all spreadsheet-derived values in session activity and combined history by rendering with text nodes.
- Separates the pinned displayed contact from the filtered list, keeping filters and counts truthful.
- Adds request protection so stale history requests cannot overwrite newer contact history.
- Adds save locks for Call Outcome and Lead Status buttons.
- Handles row-save and log-save failures separately and reports partial log failures accurately.
- Deletes only matching log rows during reset; it no longer clears and rewrites whole log sheets.
- Adds explicit button types throughout the HTML.
- Service worker caches only successful responses and tolerates an individual optional precache failure.
- Consolidates final component CSS rules while preserving the compact layout.

The packaged `config.js` remains a placeholder as requested.
