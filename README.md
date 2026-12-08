# Contact Caller PWA v2.6.5

- Fixes the first Next click appearing to reset status instead of advancing.
- Root cause: navigation compared Contact IDs while the displayed pinned contact and filtered view could contain duplicate or stale IDs.
- Navigation now uses the actual contact object and canonical worksheet-row order.
- The next eligible contact is selected by object identity, then resolved back into the filtered view.
- Previous and Next wrap safely and verify that the displayed contact actually changed.
- Retains compact colourful Lead Status buttons and autosave intervals.
