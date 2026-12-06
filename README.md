# Contact Caller PWA v1.3.1

Complete replacement PWA with a compact, contact-first screen.

## v1.3.1 changes
- Removed “One contact at a time” from the header
- Reduced header and menu-button height
- Reduced contact header, avatar and card spacing
- Put Call, WhatsApp and SMS in a compact single row
- Uses a compact fourth Map action only when an address is available
- Put Success, Failed, No answer and Later in one compact row
- Reduced action and outcome icon sizes
- Reduced phone panel and Edit button size
- Reduced remark field to one compact visible row
- Slimmed latest-status panel and bottom navigation
- Retained the fixed `100dvh` app shell, pointer swipe lock and transform recovery

## Configuration
Insert the working restricted Google browser API key in `config.js`. The browser key is public by design and must remain website- and API-restricted. Never add a client secret.

## Deploy
Replace every file in the GitHub `contact` repository root. Cache and version are synchronised to `contact-caller-v1.3.1` and `1.3.1`.

## Verification
1. Confirm the header contains only CONTACT CALLER, sync state and the menu button.
2. Confirm ordinary contacts show communication actions, remark, four outcomes and latest status with less internal scrolling.
3. Test on narrow Android screens and with long contact names.
4. Repeatedly swipe quickly and confirm the card remains centred.
5. Test Call, WhatsApp, SMS, outcomes and detailed history.
6. Confirm installation and offline launch still work.
