import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMessage, emptyProfile, updateProfile } from "./analyzer.js";
import { derivePersonality } from "./personality.js";
import { decideReply } from "./reply-policy.js";

test("detects casual and humor signals without diagnosing a person", () => {
  const result = analyzeMessage({ groupId: "g", participantId: "p", text: "Bro bu meme 😂" });
  assert.equal(result.casual, 1);
  assert.equal(result.humor, 1);
});

test("updates aggregate profile", () => {
  const next = updateProfile(emptyProfile(), { groupId: "g", participantId: "p", text: "salam qaqa" });
  assert.equal(next.messagesSeen, 1);
  assert.equal(next.casual, 1);
});

test("derives adaptive personality", () => {
  const profile = { groupId: "g", ...emptyProfile(), messagesSeen: 20, casual: 0.5, humor: 0.2 };
  assert.equal(derivePersonality(profile).tone, "relaxed");
  assert.equal(derivePersonality(profile).humor, "playful");
});

test("only replies when directly addressed in a group", () => {
  assert.equal(decideReply({ text: "salam", botName: "ZqurmBot", isGroup: true, addressedToBot: false, cooldownPassed: true }).shouldReply, false);
  assert.equal(decideReply({ text: "@ZqurmBot salam", botName: "ZqurmBot", isGroup: true, addressedToBot: false, cooldownPassed: true }).shouldReply, true);
});
