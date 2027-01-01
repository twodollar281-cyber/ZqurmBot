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
import { generateReply } from "./ai.js";
import { decideReply } from "./reply-policy.js";
import type { MessageInput } from "./types.js";

const mode = (process.env.BOT_MODE ?? "analyze").toLowerCase();
const botName = process.env.BOT_NAME ?? "ZqurmBot";
const databasePath = process.env.DATABASE_PATH ?? "./data/zqurmbot.sqlite";
const authPath = process.env.WHATSAPP_AUTH_DIR ?? "./.auth";
const store = new Store(databasePath);
const lastReplyAt = new Map<string, number>();
const cooldownMs = 30_000;
let reconnectTimer: NodeJS.Timeout | undefined;
let shuttingDown = false;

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

async function handleGroupMessage(socket: ReturnType<typeof makeWASocket>, message: WAMessage): Promise<void> {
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
  console.log(`[group observed] messages=${profile.messagesSeen} tone=${personality.tone} humor=${personality.humor}`);

  if (mode !== "reply") return;

  const mentionedJids = message.message?.extendedTextMessage?.contextInfo?.mentionedJid ?? [];
  const addressedToBot = text.toLocaleLowerCase("az-AZ").includes(botName.toLocaleLowerCase("az-AZ"))
    || mentionedJids.some(jid => jid === socket.user?.id || jid.split(":")[0] === socket.user?.id?.split(":")[0]);
  const previousReply = lastReplyAt.get(groupId) ?? 0;
  const decision = decideReply({
    text,
    botName,
    isGroup: true,
    addressedToBot,
    cooldownPassed: Date.now() - previousReply >= cooldownMs
  });
  if (!decision.shouldReply) return;

  lastReplyAt.set(groupId, Date.now());
  try {
    const reply = await generateReply({
      message: text,
      profile,
      context: store.getRecentContext(groupId)
    });
    if (reply) await socket.sendMessage(groupId, { text: reply }, { quoted: message });
  } catch (error) {
    lastReplyAt.delete(groupId);
    console.error("[AI reply failed]", error instanceof Error ? error.message : error);
  }
}

async function startWhatsApp(): Promise<void> {
  mkdirSync(authPath, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(authPath);
  const socket = makeWASocket({
    auth: state,
    logger: pino({ level: "warn" }),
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
      console.log(mode === "reply"
        ? "WhatsApp connected. AI replies are enabled only for direct mentions."
        : "WhatsApp connected. Observe-only mode: no replies are sent.");
    }
    if (connection === "close") {
      const disconnectError = lastDisconnect?.error as (Error & { data?: unknown; output?: unknown; isBoom?: boolean }) | undefined;
      console.error("[WhatsApp disconnect detail]", JSON.stringify({
        name: disconnectError?.name,
        message: disconnectError?.message,
        data: disconnectError?.data,
        output: disconnectError?.output,
        isBoom: disconnectError?.isBoom,
        stack: disconnectError?.stack
      }, null, 2));
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        console.error("WhatsApp session logged out. Remove the local auth folder and pair again.");
        store.close();
        process.exitCode = 1;
      } else if (!shuttingDown && !reconnectTimer) {
        console.log("WhatsApp disconnected; retrying connection in 5 seconds...");
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          void startWhatsApp().catch(error => {
            console.error("WhatsApp reconnect attempt failed:", error);
          });
        }, 5_000);
      }
    }
  });
  socket.ev.on("messages.upsert", ({ messages, type }) => {
    if (type !== "notify") return;
    for (const message of messages) void handleGroupMessage(socket, message);
  });
}

async function main(): Promise<void> {
  if (mode === "connect" || mode === "reply") {
    console.log(mode === "reply"
      ? "ZqurmBot starting in AI reply mode. It only replies when mentioned by name."
      : "ZqurmBot starting in observe-only WhatsApp mode.");
    await startWhatsApp();
    return;
  }
  if (mode !== "analyze") {
    throw new Error(`Unsupported BOT_MODE "${mode}". Use analyze, connect or reply.`);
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

function shutdown(): void {
  if (shuttingDown) return;
  shuttingDown = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  store.close();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch((error: unknown) => {
  console.error("ZqurmBot failed to start:", error);
  store.close();
  process.exitCode = 1;
});
