# Contact Caller PWA v1.4.0

## Remark behaviour
- Explicit Save button beside Remark
- Saves only when the remark changed
- Saves on blur, Previous, Next, Next pending, swipe and app backgrounding
- Shows Saving, Saved or Not saved status
- Outcome logging still saves the remark into both the contact row and `PWA_Call_Log`

## Follow-up-aware pending queue
- Later opens a date/time picker
- Quick choices: +1 hour, Tomorrow and Next week
- Saves the time to `Next Follow-up`
- A Later contact is excluded from Next pending until the selected time arrives
- Not contacted, Failed and No answer remain pending immediately
- Successful remains excluded
- Selecting a non-Later outcome clears Next Follow-up

## Screen-space balance
- Compact controls remain
- On taller screens the contact body distributes sections vertically using available height
- Remark, phone and action areas expand moderately without returning to oversized tiles
- Latest status remains visible and detailed history remains collapsed

## Deployment
Insert the working restricted Google API key in `config.js`, then replace every file in the GitHub `contact` repository root. Cache and assets are versioned `1.4.0`.
