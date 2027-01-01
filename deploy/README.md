# ZqurmBot Docker deployment

This deployment runs the WhatsApp bot and local Ollama model as persistent containers. It does not use GitHub Actions as a server.

## Requirements

- A Linux server or always-on computer with Docker Engine and the Docker Compose plugin.
- Enough RAM, CPU and disk for the selected Ollama model. The default Qwen 2.5 3B model can be slow on CPU-only machines.
- A WhatsApp number dedicated to the bot is recommended.

## First launch

1. Clone the repository and enter its directory.
2. Copy `.env.example` to `.env`.
3. Edit `.env`: set `BOT_MODE=reply`, choose `BOT_NAME`, and set `OLLAMA_MODEL=qwen2.5:3b` (or another model supported by Ollama).
4. Start the stack:

   ```sh
   docker compose up -d --build
   ```

5. Follow the bot logs and scan the QR code in WhatsApp → Linked devices → Link a device:

   ```sh
   docker compose logs -f bot
   ```

The first start downloads the model and can take time. The QR code appears in the bot logs. Once paired, the WhatsApp session is kept in the named `whatsapp_auth` volume and should survive container restarts and image updates.

## Operations

- Check services: `docker compose ps`
- Follow bot logs: `docker compose logs -f bot`
- Restart bot: `docker compose restart bot`
- Update code: `git pull && docker compose up -d --build`
- Stop without deleting data: `docker compose down`

**Do not run `docker compose down -v`** unless you intentionally want to delete the saved WhatsApp session, database and downloaded model.

## Important

- Docker restart policies restart a crashed process; they do not guarantee uninterrupted service or recover a logged-out WhatsApp session.
- Keep the host powered on, connected to the internet and prevent it from sleeping.
- Back up the `whatsapp_auth` and `bot_data` volumes securely. Never publish the WhatsApp auth files or QR code.
- Ollama is exposed only on the internal Compose network; do not publish port 11434 to the public internet.
- Baileys uses an unofficial WhatsApp Web protocol. WhatsApp may change it or restrict accounts. Use only with group members' knowledge and consent.
- GitHub Actions remains CI only; it is not a 24/7 runtime host.
