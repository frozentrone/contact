# Contact Caller PWA v2.0.0

## Separate call and lead states
- Call Outcome: Answered, No answer, Failed, Call later, Not contacted.
- Lead Status: New, Interested, Not interested, Appointed agent, Viewing arranged, Negotiating, Deal completed, Do not contact.
- Replaces misleading Successful with Answered.
- Adds visible Call Outcome and Lead Status worksheet columns.
- Keeps technical Last Call Outcome hidden.
- Status filtering and Performance Summary now use Lead Status.
- Pending excludes Failed calls, future follow-ups, Not interested, Deal completed and Do not contact.
- Existing Interested rows migrate to Interested; old Successful rows migrate to Answered + New rather than assuming business conversion.

Keep the deployed working `config.js`, or place the restricted Google API key in the packaged file before deployment.
