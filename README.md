# Contact Caller PWA v1.3.2

Complete replacement PWA.

## v1.3.2
- Strong release-specific CSS rules force compact action and outcome controls
- Call, WhatsApp and SMS remain in one row on narrow screens
- Success, Failed, No answer and Later remain in one row on narrow screens
- Communication and outcome controls are 38px high
- Phone panel, Edit, remark, latest status and bottom navigation are more compact
- CSS, JavaScript, configuration and manifest URLs use `?v=1.3.2` cache busting
- New professionally generated Contact Caller logo, supplied as 192px and 512px PWA icons
- Menu item: Refresh app
- Menu item: Clear cache and reload
- Clear cache unregisters service workers, deletes Cache Storage entries and reloads with a fresh query

## Configuration
Insert the working restricted Google browser API key in `config.js`. Never add an OAuth client secret.

## Deploy
Replace every file in the GitHub `contact` repository root. The release uses cache `contact-caller-v1.3.2`.

After deployment, use **Menu > Clear cache and reload** once if the app still displays a mixed older release.

## Verification
1. Confirm Call, WhatsApp and SMS occupy one compact row.
2. Confirm all four outcomes occupy one compact row.
3. Confirm the new icon appears when installing the PWA.
4. Test Refresh app.
5. Test Clear cache and reload, then confirm the current release loads.
6. Test Google sign-in, Picker, swipe stability, outcomes and detailed history.
