# Contact Caller PWA v1.4.3

## Visible version information
- The current release appears in the header beside the synchronisation status
- The Menu includes an About section showing the release number
- The page title includes the active version
- The app reads `version.json` using `cache: no-store`
- If `version.json` cannot be read, the bundled `APP_VERSION` constant is used

## Deployment
Insert the working restricted Google API key into `config.js`, then replace every application file in the GitHub `contact` repository root. If preserving the currently working deployment key, retain the deployed `config.js` rather than replacing it with the package placeholder.

Cache and asset versions are synchronised to `1.4.3`.
