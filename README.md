# Contact Caller PWA v1.4.5

## Google initialisation race fix
- OAuth initialises as soon as Google Identity Services is available
- Google Picker initialises independently when `gapi` is available
- Explicit script onload/onerror events replace the requirement that both libraries be ready together
- Automatic retry occurs when either Google script completes loading
- Sign-in no longer waits for Picker
- Opening Picker initialises Picker on demand if necessary
- Critical Sign in and Retry handlers are bound before optional app initialisation
- Global error and unhandled-promise diagnostics are shown in the Google diagnostics panel
- Static and runtime version labels are corrected to v1.4.5
- `config.js` and `version.json` remain outside service-worker caching

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in the package before upload. Replace the remaining application files. Cache and assets are versioned `1.4.5`.
