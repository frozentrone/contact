# Contact Caller PWA v1.8.0

## Cleaner worksheet schema
- Adds a visible `Call Status` column if missing
- Populates status for existing contacts whenever the worksheet loads
- Updates Call Status whenever an outcome or follow-up changes
- Keeps `Remark` and `Next Follow-up` visible
- Hides only Contact Caller technical columns: `Contact ID`, `Last Call Attempt`, `Last Call Outcome`, `Attempt Count`, and `Last Updated`
- Does not hide, move, or delete original customer/property columns

## Status values and conditional formatting
- `Successful`: green, bold
- `Failed`: red, bold
- `No answer`: orange
- `Follow-up scheduled`: blue
- `Follow-up due`: amber, bold
- `Not contacted`: grey

Formatting applies only to Call Status cells. Existing Contact Caller status rules on that column are removed before the six current rules are installed, preventing duplicate rules on repeated loads.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.8.0`.
