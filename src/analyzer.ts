import type { MessageInput, StyleProfile } from "./types.js";

const profanity = /\b(.*)\b/iu;
const swearWords = ["sik", "göt", "amk", "aq", "blyat", "fuck", "shit"];
const humorHints = ["😂", "🤣", "😅", "lmao", "ahaha", "ㅋㅋ", "meme", "zarafat"];
const casualHints = ["bro", "qaqa", "ala", "ay", "e", "ki", "da"];

export function analyzeMessage(message: MessageInput): Omit<StyleProfile, "messagesSeen" | "updatedAt"> {
  const text = message.text.trim();
  const lower = text.toLocaleLowerCase("az-AZ");
  const words = lower.split(/\s+/u).filter(Boolean);
  const has = (items: string[]) => items.some(item => lower.includes(item));
  return {
    casual: has(casualHints) ? 1 : 0,
    humor: has(humorHints) ? 1 : 0,
    profanity: swearWords.some(word => new RegExp(`(^|[^\\p{L}])${word}([^\\p{L}]|$)`, "iu").test(lower)) ? 1 : 0,
    questionRate: /[?؟]/u.test(text) ? 1 : 0,
    avgLength: words.length
  };
}

export function emptyProfile(): StyleProfile {
  return { messagesSeen: 0, casual: 0, humor: 0, profanity: 0, questionRate: 0, avgLength: 0, updatedAt: Date.now() };
}

export function updateProfile(previous: StyleProfile, message: MessageInput): StyleProfile {
  const signal = analyzeMessage(message);
  const n = previous.messagesSeen;
  const avg = (oldValue: number, newValue: number) => (oldValue * n + newValue) / (n + 1);
  return {
    messagesSeen: n + 1,
    casual: avg(previous.casual, signal.casual),
    humor: avg(previous.humor, signal.humor),
    profanity: avg(previous.profanity, signal.profanity),
    questionRate: avg(previous.questionRate, signal.questionRate),
    avgLength: avg(previous.avgLength, signal.avgLength),
    updatedAt: Date.now()
  };
}
