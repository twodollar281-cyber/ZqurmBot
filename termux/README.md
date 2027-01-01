# ZqurmBot on Android (Termux)

This is the phone-native deployment path. It runs the WhatsApp client and bot process directly in Termux; Docker is not required.

## Install

1. Install **Termux from F-Droid or the official Termux GitHub releases**. Avoid mixing Termux and add-on apps from different sources.
2. Open Termux and run:

```sh
pkg update -y && pkg upgrade -y
pkg install -y git
git clone https://github.com/twodollar281-cyber/ZqurmBot.git
cd ZqurmBot
bash termux/install.sh
```

3. Edit `.env`:

```sh
nano .env
```

Set `BOT_MODE=connect` for the first pairing. Later, after checking that it only observes the intended groups, change to `BOT_MODE=reply`. Keep the bot name unique enough that normal conversation does not accidentally trigger it.

4. Start it:

```sh
bash termux/run.sh
```

Scan the terminal QR code in WhatsApp → Linked devices → Link a device. Never send the QR code or the `.auth` directory to anyone.

## AI engine

The bot process runs on Android, but its current AI adapter expects an Ollama-compatible HTTP endpoint. Set `OLLAMA_BASE_URL` to an Ollama server reachable from the phone and `OLLAMA_MODEL` to a model installed there. The default `127.0.0.1:11434` works only if Ollama is actually running on the same device. Docker/Ollama Compose is intended for a computer/server, not standard Termux.

A fully on-device model runtime is not bundled in this release. Do not assume AI replies will work until the endpoint responds. The bot can still pair and observe groups with `BOT_MODE=connect`.

## Keep Android from stopping it

- In Android app settings, set Termux battery usage to **Unrestricted** (wording varies by OS).
- Keep Termux notifications enabled and use `termux-wake-lock` while running.
- Do not force-stop Termux; Android may still stop background processes under memory or thermal pressure.
- For long sessions, keep the phone cool and preferably charging. Continuous WhatsApp and AI use consumes battery and data.

## Data and privacy

WhatsApp auth credentials are stored in `.auth`; message style/profile data is stored in `data/zqurmbot.json`. Both are local and must not be committed or shared. Tell group members that messages are being analyzed and get their agreement. Baileys is an unofficial WhatsApp Web integration and may break or lead to account restrictions; use a dedicated number if possible.
