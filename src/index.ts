import "dotenv/config";
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  type WAMessage
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import { mkdirSync } from "node:fs";
import { Store } from "./store.js";
import { derivePersonality } from "./personality.js";
import type { MessageInput } from "./types.js";

const mode = (process.env.BOT_MODE ?? "analyze").toLowerCase();
const databasePath = process.env.DATABASE_PATH ?? "./data/zqurmbot.sqlite";
const authPath = process.env.WHATSAPP_AUTH_DIR ?? "./.auth";
const store = new Store(databasePath);

function messageText(message: WAMessage): string {
  const content = message.message;
  if (!content) return "";
  return content.conversation
    ?? content.extendedTextMessage?.text
    ?? content.imageMessage?.caption
    ?? content.videoMessage?.caption
    ?? content.documentMessage?.caption
    ?? "";
}

function recordGroupMessage(message: WAMessage): void {
  const groupId = message.key.remoteJid;
  if (!groupId?.endsWith("@g.us") || message.key.fromMe) return;
  const text = messageText(message).trim();
  if (!text) return;

  const input: MessageInput = {
    groupId,
    participantId: message.key.participant ?? "unknown",
    text,
    timestamp: Number(message.messageTimestamp ?? Math.floor(Date.now() / 1000)) * 1000
  };
  const profile = store.record(input);
  const personality = derivePersonality(profile);
  console.log(
    `[group observed] messages=${profile.messagesSeen} tone=${personality.tone} humor=${personality.humor}`
  );
}

async function startWhatsApp(): Promise<void> {
  mkdirSync(authPath, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(authPath);
  const socket = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false
  });

  socket.ev.on("creds.update", saveCreds);
  socket.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\nScan this QR from WhatsApp → Linked devices → Link a device:");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      console.log("WhatsApp connected. Group messages are being analyzed; no replies are sent.");
    }
    if (connection === "close") {
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        console.error("WhatsApp session logged out. Remove the local auth folder and pair again.");
        store.close();
        process.exitCode = 1;
      } else {
        console.log("WhatsApp disconnected; reconnecting...");
        void startWhatsApp();
      }
    }
  });
  socket.ev.on("messages.upsert", ({ messages, type }) => {
    if (type !== "notify") return;
    for (const message of messages) recordGroupMessage(message);
  });
}

async function main(): Promise<void> {
  if (mode === "connect") {
    console.log("ZqurmBot starting in observe-only WhatsApp mode.");
    await startWhatsApp();
    return;
  }
  if (mode !== "analyze") {
    throw new Error(`Unsupported BOT_MODE "${mode}". Use analyze or connect.`);
  }

  const demo: MessageInput[] = [
    { groupId: "demo-group", participantId: "member-1", text: "Qaqa bu meme lap gülməlidir 😂" },
    { groupId: "demo-group", participantId: "member-2", text: "Bro sabah görüşürük?" },
    { groupId: "demo-group", participantId: "member-3", text: "Məncə bunu başqa cür etmək olar." }
  ];
  for (const message of demo) store.record(message);
  const profile = store.getProfile("demo-group");
  console.log("ZqurmBot core ready");
  console.log("Demo group profile:", profile);
  console.log("Adaptive personality:", derivePersonality(profile));
  store.close();
}

process.on("SIGINT", () => {
  store.close();
  process.exit(0);
});
process.on("SIGTERM", () => {
  store.close();
  process.exit(0);
});

main().catch((error: unknown) => {
  console.error("ZqurmBot failed to start:", error);
  store.close();
  process.exitCode = 1;
});
