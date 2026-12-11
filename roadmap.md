# Any-voice report speech
- [x] Pick the first hi-IN/en-IN voice, else the first system voice; rate 0.85, pitch 1.0; no alerts and silent failure.

# Graceful report voice fallback
- [x] Prefer Google Indian voices, then any Indian voice, then the first system voice; remove missing-voice alerts and retain rate 0.85/pitch 1.0.
- [x] Run focused tests and verify fallback speech from the paid bill screen (27 tests passed; system English, device Hindi, and Google Indian English selected in priority order without alerts; rate 0.85 and pitch 1.0 verified with browser speech stubs, no page errors).

# TTS-friendly Speak Report
- [x] Update dynamic normal/low-stock announcements, rate 0.85 and Google-only voice selection.
- [x] Run report/stock/sales tests and verify both announcements and missing-voice warning from the bill screen (23 tests passed; paid Chai bill at ₹10 and amended bill at ₹450/stock 5 produced exact text, hi-IN, rate 0.85 and Google Hindi; missing Google voice showed a warning without speech; no browser errors. Playback captured with a speech stub; actual sound remains device-dependent).

# Persistent daily Speak Report
- [x] Set the requested Hinglish summary, exact Hindi locale and slower pace while preserving low-stock warnings.
- [x] Restore paid-order numbering after refresh to keep the local daily sales ledger intact.
- [x] Run focused tests and verify daily payment totals and report playback across refresh (25 tests passed; two payments across refresh retained two orders and ₹45, with exact hi-IN, rate 0.8, Google Hindi and no page errors; actual voice quality depends on device voices).

# Unit-based billing
- [x] Add per-item pricing units and weight/volume conversion.
- [x] Add menu unit choices and editable bill quantities.
- [x] Test calculations and verify the billing flow on desktop and mobile.

# Stock and report warnings
- [x] Add editable starting stock and remaining inventory for confirmed orders, preserving amendments and new-order deductions.
- [x] Announce every tracked item at five or below; retain the standard report otherwise.
- [x] Run stock/report tests and verify confirmation, amendment, payment, and report playback in the browser (38 tests passed; desktop/phone verified threshold five, zero stock, normal speech above five, re-payment, removal, new-order consumption and stock editing; audio captured through a speech stub, actual voice quality is device-dependent).

# Natural report announcements
- [x] Prefer Google Indian/English voices, retain device fallbacks, and wait for delayed voice loading.
- [x] Use the requested Hinglish announcement with rate 0.9 and volume 1.0.
- [x] Run focused tests and verify Speak Report from a paid-order session (11 tests passed; two paid orders totaling ₹95 produced the requested text, Google Hindi selection, rate 0.9 and volume 1.0 with delayed voice loading; actual device audio quality remains device-dependent).

# Vendor UPI settings
- [x] Add a header settings dialog and save the vendor's UPI ID on this device.
- [x] Restore saved settings after refresh and hide QR codes when the UPI ID is empty.
- [x] Test persistence and verify QR changes on desktop and phone (5 tests passed; save, reload, clearing ID and mobile dialog verified).

# Sarvam Hinglish transcription
- [x] Add a secure Sarvam audio proxy using the configured secret, saaras:v3 and codemix.
- [x] Connect recording to Sarvam, retain menu-grounded parsing and review, and show audio processing status.
- [x] Run focused tests and verify recorded audio through review and billing (22 tests; real Sarvam English recording produced ₹35 on desktop and phone; noisy Hinglish remains unverified).

# Clear multilingual voice orders
- [x] Replace unclear one-shot listening with explicit start/stop recording and visible states.
- [x] Recognize Hindi, English and regional-language orders with menu-grounded interpretation and review before billing.
- [x] Verify language interpretation, microphone error recovery and mobile flow (recorded English audio and typed Hindi/Tamil; real street-noise accuracy remains unverified).

# Touch and conversational amendments
- [x] Add touch quantity steppers with immediate totals and QR updates.
- [x] Interpret add, remove, reduce and set-quantity commands against the active order, with review before applying.
- [x] Test amendments, conversions and the desktop/mobile billing flow (34 tests; English/Hindi typed amendments verified; noisy spoken amendments remain unverified).

# Visible controls and same-order corrections
- [x] Show quantity buttons without first selecting an item, including on phones.
- [x] Keep corrections on the current order, even after removing its last item; make paid-order amendments explicit.
- [x] Verify quantity changes, reviewed amendments, totals and QR updates (38 tests and real typed interpretation; live noisy recordings remain unverified).

# Outdoor vendor interface
- [x] Use permanent high-contrast light styling, Poppins and a deep-teal header.
- [x] Give every button a 64px minimum height and thick black tactile border.
- [x] Strengthen item names, quantities and prices, then verify phone, desktop, menu and settings views (3 tests passed; all visible buttons measured at least 64px with 4px black borders and no horizontal overflow).

# Massive speak button and keypad quick add
- [x] Make the record control a full-width saffron panel reading TAP TO SPEAK with a large microphone icon.
- [x] Flash the button with a solid red halo and LISTENING... text while recording.
- [x] Show quick-add items as a chunky key grid that adds one unit per tap, then verify counting, totals and both viewports (24 tests; taps gave ₹10/₹20/₹30 and a reviewed "one more chai" kept Order #1 at ₹55).

# Outdoor bill and payment feedback
- [x] Enlarge the total and show a 250px QR with a white surface and thick black border.
- [x] Flash green once on simulated payment and replace the bill with a full-height paid panel.
- [x] Verify payment, reopening, new orders and phone/desktop layouts (6 tests passed; 250px QR, 60px totals, green flash and same-order reopening checked at 1280px, 390px and 320px without overflow).

# Manual controls and slow-network feedback
- [x] Keep 64px quantity buttons, use green for add and red for subtract, and pad each bill item by 16px.
- [x] Show a centered, giant pulsing spinner during audio transcription and order interpretation.
- [x] Verify touch adjustments and delayed audio processing on phone and desktop (10 tests passed; 64px controls, correct ₹35/₹25 totals, centered spinner and failure recovery verified at 1280px, 390px and 320px; slow response simulated).