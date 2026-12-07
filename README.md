# Contact Caller PWA v1.9.0

## Interested outcome
- Added `Interested` alongside Success, Failed, No answer and Later
- Interested is purple in the app and Google Sheets
- Interested records the attempt, timestamp, remark and call log
- Interested remains part of Pending because further action is required

## Status filtering
Replaced Pending-only with one shared status filter:
- All statuses
- Pending
- Not contacted
- Interested
- Successful
- Failed
- No answer
- Follow-up scheduled
- Follow-up due

The active filter applies consistently to contact navigation, search results, Go to contact and contact counts. Pending includes everything requiring action and excludes Successful and future Follow-up scheduled contacts.

## Performance Summary
- Total contacts
- Pending
- Not contacted
- Interested
- Successful
- Failed
- No answer
- Follow-up scheduled
- Follow-up due
- Attempted contacts
- Total attempts
- Contact, interest and success rates

Summary category buttons apply the same status filter and open the matching contact list.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.9.0`.
