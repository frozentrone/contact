## RC6 - keep the open card after saving
Call outcome and lead status saves retain the open card and its navigation anchor when a filtered refresh excludes it. Message status saves do the same in the two No answer message filters. Next/Previous resume through the matching cards; existing frozen queues and sync/write logic are unchanged. Deploy app.js, index.html, sw.js and version.json together. Retain config.js and site data. Keep RC5 as rollback. Verify the installed version and repeat the Today / Dialler opened scenario on a test worksheet.

## RC5 - filtered navigation after background sync
Keep the current card on screen when the refreshed queue excludes it. Next and Previous resume at the nearest surviving neighbour in the prior queue order, or wrap at the boundary. Leaving the last excluded card shows No matching contacts, without clearing filters. Existing remark-save guards remain in place; Next pending, search selection and Go to also stay on the card when saving fails. Background downloads still defer while a remark is unsaved.

Deploy app.js, index.html, styles.css, sw.js and version.json together. Keep deployed config.js and site data. Keep RC4 for rollback. On a test worksheet, use Not contacted, change the open contact on a second device, wait for background refresh, then tap Next. Also check empty results, offline reopening and Android Back in installed Samsung Internet.

## RC4 - menu reorganisation
Menu > Google Sheets groups Workbook & worksheet, Sync & local copy, and Connection. App maintenance is separate. Google Sheets starts expanded; other groups are collapsible. No sync, filter or storage logic changes. Deploy app.js, index.html, styles.css, sw.js and version.json together; retain config.js and site data. Keep RC3 as rollback. Check the version and open the menu after updating.

## RC3 - test worksheet only
Activity date is under the Leads filter. Matches contact cards using the existing activity cache, in device local time. Date range intersects other filters. Each card shows the latest matching event. No log or sync format changes. Deploy app.js, index.html, styles.css, sw.js and version.json together. Retain config.js and site data. Keep RC2 as rollback.

## RC2 - test worksheet only
Adds a prominent Fallback number badge beside the worksheet column name. Phone selection, duplicate matching and sync are unchanged. Deploy app.js, index.html, styles.css, sw.js and version.json together; retain config.js and site data.

## Contact Caller 3.1.0-rc.1 - TEST WORKBOOK ONLY
Deploy app.js, index.html, sw.js and version.json together. Keep deployed config.js. Do not clear site data or change the hosting origin with pending edits. Keep beta.9 as rollback; do not downgrade while RC1 has pending changes.

- Queued cell writes are re-targeted by unique Contact ID after a row move, preserving related Last Updated writes; missing IDs, duplicate IDs and header mismatches block uploads. Do not sort during live sync: a read/write race remains possible.
- Supported single-contact call/lead status batches can use a whole-group local or remote choice; all displayed field values are rechecked. Remark merge stays separate. Existing log entries are not rewritten.
- Activity retries send only missing log IDs. After a successful value response is durably recorded, an audit retry does not resend the value write. This is not transactional across devices or after a crash before receipt persistence.
- No IndexedDB schema change. Agent identification and cache/snapshot redesign not included; no claims of production readiness.

Test on a copy: sort after an offline edit (before Sync), resolve each side of a grouped conflict, and interrupt/retry sync. Check Contact IDs and logs, then check offline upgrade and Back in installed Samsung Internet.

## 3.1.0-beta.9 - TEST COPY ONLY
Conservative partial remote refresh preserves whole contacts with identifiable pending edits and retains local history; stops for moved pending rows, unknown operations or changed queue. Shared mapping write checks last read value (not atomic). Known activity append retry IDs checked before sending. Unknown agent remains unknown unless configured. Broader grouped resolution and transactional retry protection remain outstanding. Test on copied workbook. Deploy app.js, index.html, sw.js, version.json together; retain config.js and styles.css.

## 3.1.0-beta.8 - TEST COPY ONLY
Shared worksheet mapping via hidden PWA_Settings, validated against headers on load. Latest saved mapping is reused; explicit Map columns can publish a new mapping. Conflict panel spacing and recorded-time comparison improved; device clocks may differ. Existing pending queue retained. Independent downloads, broader grouped resolution, agent fallback and retry integrity still outstanding. Test on copied workbook only. Deploy app.js, index.html, styles.css, sw.js, version.json together; retain config.js.

## 3.1.0-beta.7 - TEST COPY ONLY
Adds shared PWA_Change_Log for successful queued field edits and associated resolution data. Matching logged remote values show logged time/agent/device, not proof of latest edit. Audit append is separate from value upload and can fail or duplicate under simultaneous retries; not transactional. Transitive contact dependency guard improved. Shared mapping, broader grouped resolution, independent downloads and full retry integrity still outstanding. Not RC1. Test on workbook copy. Keep config.js; deploy app.js, index.html, sw.js, version.json together.

## 3.1.0-beta.6 - TEST COPY ONLY
Independent uploads for identified unrelated contacts after a genuine conflict. Same-contact later operations and unidentified operations remain blocked. Other errors stop sync. Banner counts flagged conflicting operations. Resolution records archived locally in snapshots; not shared or exposed in history yet. Remote row timestamp shown separately from unknown field timestamp. No new field metadata sheet, newer-field highlighting or extended grouped resolution yet. Pull still waits for queue to drain. Keep config.js; deploy app.js, index.html, styles.css, sw.js, version.json together. Do not clear site data.

## 3.1.0-beta.5 - TEST COPY ONLY
Supports remark/Notes conflicts consisting of the remark and its Last Updated metadata. Keep remote drops both queued writes; Keep local and Combine retain metadata and revalidate. Other grouped operations remain pending. Separate local/remote panels; remote field timestamp unknown. Queue still stops at unresolved conflicts to avoid dependent writes. Replace app.js, index.html, styles.css, sw.js, version.json together; retain config.js; do not clear site data.

## 3.1.0-beta.4 - TEST COPY ONLY
Adds local/remote/merge resolution for single-cell queued operations, revalidates remote before accepting selection and again before upload for retained local edits. Grouped operations remain blocked. Resolution metadata persists in pending item only, not permanent history. Remote timestamps unknown, no banner count or independent queue processing yet. Remote acceptance reflected after queue drains and pull succeeds. Sync after selection. Do not clear site data. Deploy app.js, index.html, sw.js, version.json together; keep config.js and styles.css.

## 3.1.0-beta.3 - TEST COPY ONLY
Targeted regression fix: blank call outcome equals Not contacted; blank attempt count equals zero; blank lead equals New. Existing queued conflicts are checked again on Sync without clearing IndexedDB. Empty values labelled explicitly; short device identifier. Phone comparisons remain exact to avoid masking real corrections. Resolution actions, independent queue processing and remote timestamps remain outstanding. Do not discard pending edits or clear site data.

## 3.1.0-beta.2 - TEST COPY ONLY
Partial conflict guard: checks queued value operations against local snapshot and current remote values; blocks unknown baselines, moved rows and mismatches. Review in Menu > Conflicts, with local queue timestamp, agent/device and unknown remote timestamp. No resolution buttons other than Resolve later yet. Queue stops at conflict; no concurrent-write guarantee. Snapshot baselines can be stale; test only. Shared mappings and remote field timestamps not implemented. Sync beta.1 before upgrade. Deploy app.js, index.html, sw.js, version.json together; retain config.js and styles.css.

## 3.1.0-beta.1 - TEST WORKBOOK ONLY

Partial architecture preview. Adds conservative periodic remote refresh after existing queue drains, log ID deduplication in downloaded history, visible online load failure, and version-locked application cache. No migration deletes records or pending queue. Existing upload engine remains unchanged: no conflict detection, timestamp dialog, shared mappings or concurrent-write protection yet. Do not use simultaneously on a production workbook. Manual refresh needed for changed headers or added/deleted contacts. Sync pending edits on v3.0.9 first. Deploy app.js, index.html, sw.js, version.json together; retain config.js and styles.css. Test on a copy only.

## Contact Caller 3.0.9

- Map multiple address columns in worksheet order. Blank and repeated whole components omitted. Combined address appears in card and Map search; original cells unchanged. Existing mappings retain their single address until edited through Menu > Map columns.
- Sync pending edits, then replace app.js, index.html, styles.css, sw.js and version.json; keep config.js. Test multi-address mapping, sync and Back on a workbook copy.

## 3.0.8
Primary phone column in mapping; fallback in worksheet order; primary-only duplicates; batch scans retained source cells; WhatsApp username above actions. Sync pending edits before online reload to confirm mapping.

## Contact Caller 3.0.7

- Compact username editor, contextual status row, growing Remark below statuses.
- Last WhatsApp destination remembered on explicit app handoff only.
- Deploy app.js, index.html, styles.css, sw.js and version.json together; keep deployed config.js.

## Contact Caller 3.0.6

- On first online load, map header row, Name, optional Address and one or more Phone columns. Preview up to three contacts. Menu > Map columns changes the mapping after queued edits are synced.
- Original phone columns and labels stay in place. Corrections write only to the chosen source cell as text. WhatsApp Username is a separate worksheet field: record it manually for the contact while viewing the relevant number. No lookup or username chat links.
- Deploy app.js, index.html, styles.css, sw.js and version.json together over 3.0.5. Keep the deployed config.js. Sync existing edits before upgrading or rearranging columns in Sheets. Verify first load, worksheet switching, phone selection, username save and reload, reconnect sync and Android Back on a workbook copy.

## Contact Caller 3.0.5

- Autosync keeps its configured interval. A Google 401 pauses uploads, preserves pending writes, and offers Reconnect & sync with a pending count. No automatic sign-in popup. Other errors retain their own messages.
- Reconnect & sync resumes the existing spreadsheet queue without loading a different worksheet or moving the current contact. Closing Google sign-in leaves pending changes local.
- Normal contact edits and activity writes can enter the local queue without a token. The browser remains the only copy until Sheets accepts the writes.
- Deploy app.js, index.html, sw.js and version.json together. Keep config.js and styles.css. On a test workbook verify expiry, cancellation, offline edits, reconnection, and Back in the installed app.

## Contact Caller 3.0.4

- Answered no longer automatically saves Not interested. Choose the lead status explicitly. Existing worksheet values are not rewritten.
- The contact activity view hides the old automatic default and outcome-driven lead reset entries, while preserving the original log rows and showing calls and manual choices. The existing outcome-driven lead reset rule itself is unchanged.
- Changing Messaged or Not messaged logs the manual choice. Selecting the current choice does not create an entry. Opening a message draft is not confirmation of sending.
- Deploy app.js, index.html, sw.js and version.json together. Keep config.js and styles.css.

## Contact Caller 3.0.3

- Separate Not messaged and Messaged buttons. For eligible No answer contacts, Not messaged is selected unless a flag is saved. Selecting the current value does not queue a write.
- Recording Answered for a New lead saves Not interested. Existing statuses are not overwritten by this default; opening the worksheet does not apply it retroactively.
- Removes the legacy blocked status from active filters and summary. Existing worksheet values and history are not bulk rewritten; the messaging block still applies to existing entries.
- Deploy app.js, index.html, styles.css, sw.js and version.json together. Keep config.js. Verify both button pairs, a previously blocked record, sync/reload and Back in the installed app on a test workbook.

## Contact Caller 3.0.2

- Exit offers Stay and Exit when no worksheet is loaded or the loaded workbook has no pending writes or unsaved remark. With changes, Sync & exit and Exit without syncing remain available.
- Back navigation and the sync engine are unchanged. Upgrade from 3.0.1 by deploying app.js, index.html, styles.css, sw.js and version.json together. Keep the deployed config.js.
- In the installed PWA, verify Back on the connection screen, on a clean worksheet, and with an unsaved remark or queued edit.

## Contact Caller 3.0.1

- Worksheet name and contact counter share the available space equally and use identical label typography and button height. Long names truncate with an ellipsis. Worksheet switching and Go to contact are unchanged.
- Upgrade from 3.0.0: deploy app.js, index.html, styles.css, sw.js and version.json together. Keep the deployed config.js. Check equal widths on a phone, a long worksheet name, both button actions, and Android Back in the installed PWA.

## Contact Caller 3.0 (3.0.0)

- The larger worksheet name next to the contact counter opens a picker for other visible tabs in the same spreadsheet. The counter still opens Go to contact.
- Sync & switch saves the current remark, verifies the workbook queue is empty, then loads the chosen worksheet. On failure the current worksheet is retained. Cancel and Android Back dismiss the topmost dialog; active confirmation is kept open while switching.
- Replace app.js, index.html, styles.css, sw.js and version.json together over v2.11.21. Keep working config.js. Verify successful and failed switches, pending remarks, the counter and Android Back on two test tabs in the installed PWA.

## Contact Caller PWA v2.11.21

- Adds Sync beside Menu. The banner button and Menu > Sync now use the same action and disable during manual sync. The existing status line reports the result, including pending writes.
- Shows the active worksheet tab name beside the filtered position counter. Long titles truncate and the button still opens Go to contact.
- Upgrade from v2.11.20 by replacing app.js, index.html, styles.css, sw.js and version.json together. Keep working config.js. Check a long tab title, a worksheet switch, the filtered count, sync with pending edits on a test workbook, and Back in the installed app.

## Contact Caller PWA v2.11.20

- Uses the existing Lead Status column for the message toggle. Empty means New in the app; Messaged means New with follow-up. Non-default lead statuses retain their base text, with ` | Messaged` appended only when marked. Loading does not rewrite existing Lead Status cells.
- Message follow-up is no longer a required header. Existing legacy flags remain readable. Toggling a legacy row writes the combined status and clears its old flag in the same queued request; the old column is not deleted.
- Pending writes sync in creation order and stop on failure so an older value cannot be retried over a newer one. Sync now reports when writes remain queued. Buttons, filters and Back handling retain their v2.11.19 layout and behavior.

### Deploy and verify

Sync existing changes before upgrading. Replace app.js, index.html, sw.js and version.json together; retain the deployed config.js and styles.css. First use a workbook copy without the Message follow-up header. Verify a blank Lead Status appears as New; on an eligible No answer contact, toggle on, sync and reload, then toggle off and confirm the cell is blank again. Verify both Calls filters and Android Back in the installed PWA. If testing a legacy workbook, verify the old flag is carried forward, not lost. Do not open the migrated workbook in older app versions.

## Contact Caller PWA v2.11.19

Moves the message status toggle below Remark, immediately after Not interested, using the same icon-and-label lead action layout. The top bar again has Calls, Leads and Search. Message eligibility, saved flags, follow-up filters, sync and Back behavior are unchanged.

Deploy app.js, index.html, styles.css, sw.js and version.json together over v2.11.18. Keep your working config.js. Check the three action buttons in the installed app, then verify No answer enables the toggle and Answered enables the lead choices instead.

## Contact Caller PWA v2.11.18

- A Not messaged / Messaged toggle sits beside Leads. It can be changed only on eligible No answer contacts and reuses the existing Message follow-up column. Blank means Not messaged; existing Messaged values are preserved. Merely opening a draft does not mark it.
- Repeated pending toggles for the same row replace that field's pending write, without changing the sync engine.

### Deploy and verify

Replace app.js, index.html, styles.css, sw.js and version.json from the archive. Keep working config.js. On a workbook copy, toggle a No answer contact twice before syncing and verify the final state after reload. Verify the two follow-up filters, a disabled toggle on Answered, and Back in the installed PWA.

## Contact Caller PWA v2.11.17

- Retires Deal completed as a selectable lead status and filter. Removes the Completed card and Completion rate. Existing values remain readable on contact badges and in history; no bulk migration or reset is performed.
- Deploy app.js, index.html, sw.js and version.json together over v2.11.16. Keep working config.js and styles.css. Verify the version and check a previously completed contact on a workbook copy, the Lead Status summary, the message follow-up filter and Back handling.

## Contact Caller PWA v2.11.16

- Retires Viewing arranged, Negotiating and Appointed agent from selectable statuses and filters. Existing saved values remain readable on contact badges and in history.
- For No answer, manually choose Mark as messaged after sending. Opening an external draft does not mark it. This is a contact-level flag, so it is retained on a later missed call; the Call Outcome and Lead Status fields are not updated by this action. Clear all statuses clears it along with the existing reset fields.
- On the first online Load contacts, approve adding the Message follow-up worksheet column. If pending edits cause an old local copy to load, sync them and load online again before using the new field.

### Deploy and verify

Replace app.js, index.html, styles.css, sw.js and version.json together. Keep working config.js. Try on a workbook copy first. Mark a No answer contact as messaged and check the unmessaged filter, unchanged call outcome, and persistence after sync and reload. Verify the installed version, existing legacy labels, and Back behaviour.

## Contact Caller PWA v2.11.15

- Removes WhatsApp (device default) from the composer and from message routing. Android still offers SMS, WhatsApp Personal and WhatsApp Business. Elsewhere, use Copy draft for WhatsApp or explicitly choose SMS. No external app opens until Open selected app is tapped.
- The picker retains visible text labels; no logo files are included.
- Deploy app.js, index.html, sw.js and version.json together over v2.11.14. Keep working config.js and existing styles.css. Verify the Android destinations and the copy-only WhatsApp path on non-Android. Check the installed version and Back behaviour.

## Contact Caller PWA v2.11.14

- Route in-app dialogs through a single browser-history handler. Back dismisses a dialog without undoing filter selections, and closing through the UI cleans up its history entry. Root Back offers Stay, Sync & exit, and Exit without syncing. Sync & exit checks the current workbook queue after sync; incomplete sync keeps the app open.
- An installed PWA may have no prior page. If it cannot leave via history, the app releases its guard so Android Back or Home can leave. Platform Back delivery is browser-dependent; native prompts are not controlled by the app.
- Deploy app.js, index.html, styles.css, sw.js and version.json together. Retain working config.js. Test installed on Samsung Internet and Brave/Chrome: filters, nested dialogs, repeated close/reopen, Back from the root, and offline or failed sync. Use a workbook copy for the first sync test.

## Contact Caller PWA v2.11.13

- Swaps the main filter buttons: Calls, Leads, Search. Filter behaviour is unchanged.
- Deploy app.js, index.html, sw.js and version.json together. Keep working config.js and existing styles.css. Verify the installed version and open both filters.

## Contact Caller PWA v2.11.12

- Call Outcome and Lead Status share one filter-card layout. Each selected card shows a single tick; cards remain readable and the dialogs stay open until dismissed.
- Removed the duplicate Call Outcome filter grid and the Lead Status summary Clear filters button. All leads and All outcomes reset only their respective filter. The search panel's separate clear action remains.
- Progress, count and summary calculations are unchanged.

### Deploy and verify

Replace app.js, index.html, styles.css, sw.js and version.json together. Keep working config.js. Check that both panels show the same card layout on a narrow screen, each has one active tick, selections leave the dialog open, and each All card resets only its own filter. Check the installed PWA updates to v2.11.12 and opens offline as before.

## Contact Caller PWA v2.11.11

- All 11 in-app HTML dialogs now have one sticky top-right close button. This does not alter native browser prompts. Existing save, cancel, reset and filter actions are retained.
- The message composer uses single-choice buttons for English / 中文 and for the opening channel. The channel group wraps, with extra vertical spacing. Choosing a channel keeps the draft and does not launch anything. Android-only choices remain hidden on other platforms.
- Deploy app.js, index.html, styles.css, sw.js and version.json together; retain the deployed config.js. Verify version, scroll the menu and close from the bottom, and check composer selection, Undo and unchanged draft on channel switch. Confirm opening an external app still requires an explicit tap.

## Contact Caller PWA v2.11.10

- About is last in the menu. Added spacing above Message templates.
- Startup filters are All leads and All outcomes. Selecting a filter keeps its panel open. Performance cards show only one selection tick.
- Clear this contact's activity log deletes matching Contact ID rows in both log tabs, after confirmation, online only, with no pending writes. The main contact sheet is not edited by this action.

### Deploy and verify

Replace app.js, index.html, styles.css, sw.js and version.json together. Keep working config.js. Check version and filter controls, then test a status reset and single-contact history clear on a workbook copy containing two test contacts. Verify that the second contact's logs and both main rows remain intact after the history clear. Do not edit the log tabs during this test. Check normal PWA update and offline behaviour.

## Contact Caller PWA v2.11.9


## Contact Caller PWA v2.11.8

Adds three editable Penang property-owner introductions in English and Mandarin, shared by SMS and WhatsApp. Existing non-blank templates are preserved. Empty slots show starter wording on upgrade until preferences are saved; after saving, cleared slots stay blank. Previous channel-specific wording is still available for import into an empty or unchanged starter slot.

Deploy app.js, index.html, sw.js and version.json together. Keep working config.js and current styles.css from v2.11.7. Check version and open Settings > Message templates. Verify existing text remains, starters can be replaced or cleared, and the saved wording appears in both channels. The rest of the composer, Sheets and sync logic is unchanged.

## Contact Caller PWA v2.11.7

- Shared editable SMS/WhatsApp composer and three bilingual template slots. English and Mandarin are independently authored. Empty language shows a blank draft. Try another wording rotates through distinct rendered drafts; Undo restores the previous exact text and language.
- Settings > Message templates: assign any legacy SMS/WhatsApp wording to an empty language slot and Save preferences. The old settings are retained separately. Fresh installations start with empty slots.
- Does not send messages or confirm delivery. No changes to sheet layout, phone highlights, call handling, queue logic or sync. Composer continues to record an Opened activity on attempted handoff.

### Deploy and verify

1. Back up deployment. Replace app.js, index.html, styles.css, sw.js and version.json together. Keep working config.js. Manifest, icons and offline page are unchanged.
2. Check upgrade to v2.11.7 and preservation of both legacy drafts. Set bilingual variants in Settings, save and reopen. Verify language toggle, no-repeat wording, Undo, empty-language handling and unchanged draft on channel switch.
4. On a workbook copy, check status colours and phone highlights still work. Check offline template editing and existing offline app behaviour.

## Contact Caller PWA v2.11.6

- On online Load contacts, adds amber fill to every instance of a duplicate phone number across contact rows and recognised phone columns, using the existing app number normalisation. Repetition only within one row does not count.
- Adds pale red fill to the first recognised phone column when all phone fields on a nonempty row are blank or whitespace. Unused secondary fields and empty rows are not marked.
- Phone highlights are a snapshot, refreshed on the next online Load contacts. The feature replaces only its own tagged conditional-format rules and sends no contact-value writes. A phone-rule error is shown without discarding the worksheet load. Existing sync, log and status code is unchanged.

### Deploy and verify

- Back up the current deployment. Deploy app.js, index.html, sw.js and version.json together, preserving your working config.js. Manifest, icons, CSS and offline page are unchanged.
- Open a workbook copy online and use Load contacts. Verify a number repeated in two rows across different phone columns is amber in both, a number repeated only on one row is not amber, and a row without any numbers has only its first phone cell highlighted pale red. Check that Lead Status and Call Outcome colours still work.
- Reload online and verify that the highlighting rules do not accumulate. Correct a test number, sync, and load the copy online again to verify that stale flags disappear. Check the installed app shows v2.11.6 and that its normal offline workflow still works.
- Existing v2.11.5 Load contacts behaviour is unchanged: it can recalculate and rewrite Call Outcome and Lead Status. Do not use Clear all statuses or delete columns to refresh phone highlights.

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
