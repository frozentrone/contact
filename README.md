# Contact Caller PWA v2.3.1

- Fixes Close and Cancel buttons in dialogs after the v2.3.0 explicit-button-type hardening.
- Buttons with `value="cancel"` inside `form method="dialog"` now use `type="submit"` and `formnovalidate`, allowing the browser to close the dialog correctly.
- Other action buttons remain `type="button"` to prevent accidental form submission.
- No contact, filter, logging, reset, WhatsApp or Google Sheets logic was changed.
