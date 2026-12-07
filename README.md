# Contact Caller PWA v2.2.3

- Fixes WhatsApp opening the main menu.
- WhatsApp now opens its message dialog directly when the selected phone number is valid.
- Incomplete optional agent/template profile fields no longer redirect WhatsApp to Settings.
- Adds explicit `type="button"` to the WhatsApp and menu buttons.
- Stops WhatsApp click propagation to prevent any unrelated click handler from firing.
