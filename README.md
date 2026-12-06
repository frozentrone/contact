# Contact Caller PWA v1.4.4

## Google sign-in repair and diagnostics
- Google OAuth initialisation is no longer blocked by a missing Picker API key
- OAuth uses the Client ID; the API key is checked only when opening Google Picker
- Added Google Identity Services `error_callback`
- Displays popup and OAuth errors visibly
- Shows the active origin, abbreviated OAuth Client ID, API-key state and Google-library state
- Added Retry Google initialisation
- `config.js` and `version.json` bypass the service-worker cache and use network `no-store`
- Sign-in button is disabled only while loading or while a sign-in request is active

Google documents that popup failures are reported through `error_callback`. The visible diagnostics will distinguish popup failure, popup closure, OAuth denial, missing client ID, library loading failure and missing Picker key.

## Deployment
Do not overwrite a working `config.js` with the placeholder file. Either retain the deployed working `config.js`, or place the restricted browser API key into this package before upload. Replace the remaining application files. Cache and assets are versioned `1.4.4`.
