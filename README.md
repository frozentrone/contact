# Contact Caller PWA v1.6.1

## Correct Google reconnection model
- Removed the unsupported automatic token request on app start
- Local sessions restore immediately without blocking on Google
- Restored sessions show a compact Reconnect Google and sync strip
- The strip displays the number of locally queued changes
- Google authorisation now starts only from a user tap
- Existing Google consent may make reconnection shorter, but the app does not claim a persistent browser token
- Queued changes synchronise immediately after reconnection
- The strip disappears after successful connection and synchronisation
- Google access tokens remain memory-only and are not stored in IndexedDB or localStorage

## Local protection retained
IndexedDB resume, local-first remarks and outcomes, durable contact-row and call-log queues, online retry, Sync now, Clear local session and exact contact/filter restoration remain included.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in the package before upload. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.6.1`.
