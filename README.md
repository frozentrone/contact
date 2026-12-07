# Contact Caller PWA v1.8.1

## Prominent latest-status panel
The Latest status panel in the contact card now changes immediately according to the active contact's derived Call Status:

- `✓ SUCCESSFUL`: green
- `✕ FAILED`: red
- `○ NO ANSWER`: orange
- `⏱ FOLLOW-UP SCHEDULED`: blue
- `⚠ FOLLOW-UP DUE`: amber
- `○ NOT CONTACTED`: neutral grey

The colour is applied when a contact is displayed and immediately after an outcome or follow-up is saved. The timestamp, follow-up time and attempt badge use the same accessible colour theme. Light and dark colour schemes are included.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.8.1`.
