# AwaazPay

Role & Objective:
Act as a senior full-stack developer and build a functional, mobile-responsive web app prototype called "BoliBill". It is a voice-first Point of Sale (POS) and billing system designed specifically for Indian street food vendors and tea stalls operating in chaotic, high-footfall environments. The UI must be extremely simple, with large buttons and high contrast for outdoor use.

Core User Flow & Features:

1. Menu Setup (Settings View):

Create a simple interface where the vendor can pre-add items and their rates (e.g., "Chai" - 10, "Samosa" - 15).

Store these items in a local state or array so the app remembers them during the session.

2. Voice-Activated Order Taking (Main View):

Include a large, prominent microphone button. When tapped, it should use the Web Speech API (SpeechRecognition) to listen for the vendor's order.

Example voice input: "5 cup chai and 2 plate samosa".

Parse this text to match the items in the pre-loaded menu and extract the quantities.

Display the recognized items and quantities on the screen for the vendor to verify.

3. Auto-Calculation & Order Management:

Automatically calculate the total bill amount based on the pre-loaded rates (Quantity x Rate).

Assign a sequential Order Number to every new order (e.g., if the last order was #4, this becomes #5).

4. Dynamic UPI QR Code Generation:

Generate a dynamic UPI QR code that is locked to the exact final bill amount. Use a standard UPI URI format (e.g., upi://pay?pa=bolibill@upi&pn=VendorName&am=TotalAmount).

Display this QR code prominently on the screen for the customer to scan.

5. Hands-Free Audio Payment Confirmation:

Next to the QR code, include a "Simulate Payment Received" button (to act as the backend webhook for this prototype).

When clicked, use the Web Speech API (SpeechSynthesis) to play a loud, clear audio confirmation in a natural voice: "Order number [X] paid."

Show a green "Paid" checkmark on the screen.

Technical Requirements:

Use a modern frontend framework (React or plain HTML/CSS/JS).

Use Tailwind CSS for styling. Keep the design vibrant and clean.

Use a QR code generation library (like qrcode.react or a CDN for qrcode.js).

Handle errors gracefully (e.g., if the microphone doesn't pick up the order, show a "Didn't catch that, tap to try again" message).

Deliverable:
A working, interactive single-page web application prototype that demonstrates this exact workflow from voice input to audio payment confirmation.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://awaazpay.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0f13632d-62e7-4c37-a15c-32e8b886c07e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
