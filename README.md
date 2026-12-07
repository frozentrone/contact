# Contact Caller PWA v2.3.2

- Fixes the SMS action not opening the device SMS application.
- SMS no longer requires optional agent-profile fields to be complete.
- The Open SMS button is enabled whenever the selected contact number is valid.
- Uses `window.location.assign()` with the platform-appropriate `sms:` URI.
- Closes the message dialog before handing off to the SMS application.
- SMS logging runs independently, so a logging delay or failure cannot block the SMS hand-off.
