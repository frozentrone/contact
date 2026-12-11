## Contact Caller PWA v2.11.5

- Adds Google Sheets conditional formatting to the Call Outcome data column: grey (Not contacted), green (Answered), amber (No answer), red (Failed), blue (Call later).
- Leaves custom Call Outcome formatting rules in place and gives them priority over the new rules. The existing Lead Status palette and setup are unchanged.
- Hides both new and existing internal log worksheets and excludes them from the in-app worksheet selector. Existing history and log schemas are retained.
- Updates the PWA asset versions and cache. Cache cleanup is scoped to Contact Caller caches.

### Deploy and verify

1. Back up your existing deployment. Replace app.js, index.html, sw.js and version.json together. The manifest, CSS, icons and offline page are unchanged; keep your working config.js (the baseline archive has a placeholder Picker API key).
2. Test from a local HTTP server or staging deployment with your usual OAuth configuration. Open a test workbook online, choose a contact worksheet and press Load contacts. If the app restores a pending local snapshot instead, sync pending changes and then load the worksheet online again.
3. Confirm the app shows v2.11.5. In Google Sheets, check both log tabs are hidden, all five outcomes colour the matching cells below the header, and Lead Status formatting remains in place.
4. Reload the same worksheet and confirm the five matching rules do not accumulate. Record a test outcome and lead-status change, sync, then check the in-app activity log. Verify the installed app reloads on the new version and confirm the existing offline behaviour.

# Contact Caller PWA v2.11.4

- Locks Remark Save geometry across normal, hover, focus, active, disabled, saving and saved states.
- Keeps Save anchored inside the bottom-right of the remark field.
- Keeps Saving/Saved status inside the reserved bottom-left area.
- Reserves permanent textarea space for both controls.
- Retains app-like zoom controls, unified status buttons and all v2.11.3 features.
