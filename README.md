# ZqurmBot

Adaptive Azerbaijani WhatsApp group companion. The first milestone is a safe, testable conversation-analysis core; WhatsApp transport is isolated behind an adapter.

## Current status
- Conversation style signals and group-level profile
- SQLite persistence with minimal, bounded message samples
- Conservative reply gating (no reply to every message)
- WhatsApp Web transport scaffold (unofficial; account restriction risk)
- Analysis-only default: no outbound messages until explicitly enabled

## Requirements
- Node.js 20+
- A persistent host for live WhatsApp connectivity (GitHub Actions is CI, not an always-on WhatsApp server)

## Setup
1. Copy `.env.example` to `.env`.
2. Run `npm install`.
3. Run `npm test` and `npm run build`.
4. Run `npm run dev` for local analysis mode.

## WhatsApp connection
Baileys uses the unofficial WhatsApp Web protocol. It may break or cause account restrictions. Use a dedicated number, obtain group members' consent, and never commit the auth directory. Existing group support is not guaranteed by Meta's official Groups API.

## Privacy
The initial implementation stores aggregate style signals and a short bounded context, not a psychological profile. Do not use it to infer sensitive traits. Group members should be informed and able to opt out. Do not log message contents or credentials.
