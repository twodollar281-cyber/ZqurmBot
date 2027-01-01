import "dotenv/config";
import { Store } from "./store.js";
import { derivePersonality } from "./personality.js";
import type { MessageInput } from "./types.js";

const path = process.env.DATABASE_PATH ?? "./data/zqurmbot.sqlite";
const store = new Store(path);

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
