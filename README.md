# Contact Caller PWA v1.5.1

## Remark save control
- Save is positioned inside the lower-right corner of the remark box
- The remark field reserves bottom and right padding so text does not sit behind Save
- Saving status appears inside the lower-left of the same box
- Existing explicit and automatic remark-saving behaviour is retained

## Android Back guard
- Replaced the incomplete inherited Back implementation with a complete two-entry History API guard
- App start creates a base state and a guard state
- Back closes an open dialog, detailed history, or phone editor first
- Otherwise Back shows Exit Contact Caller rather than immediately leaving
- Stay closes the prompt and keeps the guard active
- Exit saves a changed remark, then releases both app history entries
- Save failure offers Stay or Exit anyway
- Duplicate exit prompts and repeated save operations are blocked

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in the package before upload. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.5.1`.
