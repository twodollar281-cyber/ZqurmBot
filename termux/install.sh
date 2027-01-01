#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

if [ ! -d "${PREFIX:-}" ] || [[ "${PREFIX:-}" != *com.termux* ]]; then
  echo "Run this script inside the Termux app, not a Linux shell or PRoot."
  exit 1
fi

pkg update -y
pkg upgrade -y
pkg install -y nodejs-lts git
node --version
npm --version

if [ ! -f .env ]; then
  cp .env.example .env
fi
mkdir -p data .auth
npm install
npm run build

echo
echo "Install complete. Edit .env and set BOT_MODE=connect first."
echo "Then run: npm start"
