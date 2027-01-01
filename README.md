# ZqurmBot

Adaptive Azerbaijani WhatsApp group companion. Version 0.3 adds an AI response engine using local Ollama.

## Features
- WhatsApp Web pairing through Linked devices using a terminal QR code.
- Learns aggregate group conversation style, humor and formality.
- Stores a bounded recent context and group profile in SQLite.
- Local AI generation through Ollama; no paid AI API key is required.
- Replies only in explicit `reply` mode and only when the bot name is mentioned or its WhatsApp account is tagged.
- 30-second per-group reply cooldown; private chats and unaddressed messages are ignored.

## Requirements
- Node.js 22+
- Ollama running on the same host (or a reachable private Ollama server)
- Download a model, for example: `ollama pull qwen2.5:3b`
- A persistent Node.js host for live WhatsApp connectivity

## Docker deployment

For an always-on server or computer, use the Docker Compose deployment. It runs the bot and Ollama in persistent containers, downloads the selected model on first startup, and preserves the WhatsApp session and database in named volumes. See [deploy/README.md](deploy/README.md). Docker restart policies help recover from process crashes, but a powered-on host and internet connection are still required.

## Setup
1. Copy `.env.example` to `.env`.
2. Run `npm install`.
3. Start Ollama and download the model: `ollama pull qwen2.5:3b`.
4. Set `BOT_MODE=connect` to observe groups without sending messages, or `BOT_MODE=reply` to enable AI responses to direct mentions.
5. Run `npm run dev` and scan the QR code from WhatsApp → Linked devices → Link a device.

Use `BOT_MODE=analyze` for the local demo. Ollama inference is local and does not require a paid API key, but the machine still needs enough memory and CPU/GPU to run the selected model.

## Safety and limitations
Baileys uses the unofficial WhatsApp Web protocol. It may break or lead to account restrictions; access to existing groups is not guaranteed. A dedicated number is recommended. Group members should be informed and agree to message analysis.

The bot does not reply to every group message. It responds only when addressed by name or tagged, and applies a cooldown. GitHub Actions is CI, not an always-on WhatsApp server. The local `.auth` folder contains login credentials; never commit or share it.

## Privacy
Only new group messages received while connected are analyzed. The database stores aggregate style signals and up to 20 recent messages per group (each truncated to 500 characters). The AI prompt uses a short recent context. Do not use this system to infer sensitive traits. Provide a way for group members to opt out and delete their group data.


## Android phone deployment

Run ZqurmBot directly on Android with Termux (no Docker required). Follow [the Termux setup guide](termux/README.md). The Android path uses a portable JSON store instead of a native SQLite module. The WhatsApp process can run on the phone, but AI replies still require a reachable Ollama-compatible endpoint; a fully on-device model runtime is not included yet.
