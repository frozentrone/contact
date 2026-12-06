# Contact Caller PWA v1.4.2

## Android Back behaviour
- Back closes the top open dialog first
- Back collapses detailed history if expanded
- Back closes the phone editor if expanded
- Otherwise Back opens an Exit Contact Caller confirmation
- Exit attempts to save a changed remark before navigation
- If remark saving fails, the user can Stay or Exit anyway
- Repeated Back presses do not open duplicate confirmation dialogs
- Uses a guarded History API entry and `popstate`

## Existing functionality retained
Google sign-in, Picker, remarks, scheduled follow-ups, pending-only controls, go-to contact, result lists, compact layout, swipe stability, refresh, clear cache, PWA installation and offline shell.

## Deployment
Insert the working restricted Google API key into `config.js`, then replace every file in the GitHub `contact` repository root. Cache and assets are versioned `1.4.2`.
