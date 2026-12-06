# Contact Caller PWA v1.5.0

## Card layout
- Removed swipe navigation and the swipe hint
- Previous, Next pending, Next and Go to contact are the supported navigation methods
- Removed swipe transforms and pointer gesture handlers
- Removed vertical `space-evenly` distribution that created large blank areas
- Tightened gaps between phone, communication actions, remark, outcomes and latest status
- Increased the remark text box to 96px on normal screens and 72px on shorter screens
- Communication and outcome controls are moderately compact while retaining readable icons and labels

## Worksheet selection
- Load contacts reduced to 48px high and 72% maximum panel width
- Removed the oversized empty area above Load contacts
- Added active spreadsheet and worksheet information in the menu
- Added Change worksheet to the menu
- Change worksheet saves a changed remark, reopens the current spreadsheet's worksheet list and preselects the active worksheet
- The contact card remains hidden while choosing a replacement worksheet and returns after a successful load

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in the package before upload. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.5.0`.
