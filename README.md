# Contact Caller PWA v1.7.2

## SMS introduction template
- Adds Agent name, optional business/agency name, service area and callback phone number settings
- Adds an editable SMS template for introducing property sales and rental services
- Supports placeholders: `{{name}}`, `{{phone}}`, `{{agent_name}}`, `{{business_name}}`, `{{area}}`, `{{agent_phone}}`
- SMS opens an editable preview before launching the phone's messaging app
- Open SMS is disabled until the contact number, agent name and callback number are valid
- Logs `SMS · Opened` only when the messaging app is launched
- Does not claim an SMS was sent or delivered
- WhatsApp uses the same agent placeholders and validates the callback details

## Default SMS
Hi `{{name}}`, this is `{{agent_name}}`. I help clients buy, sell and rent properties in `{{area}}`. If you or someone you know needs help with a property, feel free to call or WhatsApp me on `{{agent_phone}}`. Thank you.

## Deployment
Retain the working deployed `config.js`, or place the restricted API key in this package before uploading. Replace the remaining application files. Cache, static label, runtime label and assets are versioned `1.7.2`.
