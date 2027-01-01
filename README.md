# ZqurmBot

Adaptive Azerbaijani WhatsApp group companion. Version 0.2 adds a real WhatsApp Web connection in **observe-only mode**.

## What works
- Pairs through WhatsApp Linked devices using a terminal QR code.
- Receives new messages from groups and ignores private chats and the bot's own messages.
- Builds a persistent group-level conversation-style profile in SQLite.
- Derives a relaxed/neutral/formal tone and humor level from observed language.
- Does not send replies. AI-generated responses and safe reply controls are a later milestone.

## Requirements
- Node.js 20+
- A computer or persistent Node.js host with terminal access for QR pairing
- A dedicated WhatsApp number is strongly recommended

## Run locally
1. Copy `.env.example` to `.env`.
2. Run `npm install`.
3. Run `npm test` and `npm run build`.
4. For the local demo, run `npm run dev`.
5. For WhatsApp pairing, set `BOT_MODE=connect` in `.env` and run `npm run dev`.
6. Scan the terminal QR code in WhatsApp → Linked devices → Link a device.

The local `.auth` directory contains login credentials. Keep it private, never upload it to GitHub, and never share its contents or QR code publicly. If pairing is lost, run the pairing flow again.

## Important limitations
Baileys uses the unofficial WhatsApp Web protocol. It is not an official WhatsApp Business Groups integration, may break, and may lead to account restrictions. Access to existing groups is not guaranteed. Obtain clear consent from group members before analyzing messages.

GitHub Actions only runs CI checks; it is not an always-on WhatsApp server. A live bot needs a persistent Node.js host. This release only observes and analyzes messages: it does not reply, call an AI model, or send messages.

## Privacy
Only group messages received while connected are analyzed. The database stores aggregate style signals and a bounded recent context (up to 20 messages per group, each truncated to 500 characters). Do not use it to infer sensitive traits. Inform members and provide an opt-out/removal process before real deployment.
