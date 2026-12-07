# Contact Caller PWA v1.7.1

## Phone validity checker restored
- Validates every displayed phone number
- Revalidates live while editing
- Validates before Save number, Call, SMS and WhatsApp
- Disables communication actions for invalid numbers
- Blocks invalid saves unless the user deliberately chooses Save anyway
- Accepts spaces, brackets, hyphens, leading `+`, `00` international prefixes and local `0` prefixes
- Uses the configured default country code for domestic numbers
- Provides strict Malaysian mobile and fixed-line length/prefix checks
- Provides E.164 length and format checks for other international numbers, clearly labelled as not country-prefix verified
- Rejects letters, malformed plus signs, unsupported star/hash service numbers, too-short numbers and numbers exceeding the 15-digit E.164 maximum

The checker detects format and numbering-plan plausibility. It cannot confirm whether a number is assigned, active, reachable or belongs to the intended contact.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.7.1`.
