import type { ReplyDecision } from "./types.js";

const directMention = (text: string, botName: string) =>
  text.toLocaleLowerCase("az-AZ").includes(botName.toLocaleLowerCase("az-AZ"));

export function decideReply(input: {
  text: string;
  botName: string;
  isGroup: boolean;
  addressedToBot: boolean;
  cooldownPassed: boolean;
}): ReplyDecision {
  if (!input.isGroup) return { shouldReply: false, reason: "private-chat-disabled" };
  if (!input.cooldownPassed) return { shouldReply: false, reason: "cooldown" };
  if (!input.addressedToBot && !directMention(input.text, input.botName)) {
    return { shouldReply: false, reason: "not-addressed-to-bot" };
  }
  if (!input.text.trim()) return { shouldReply: false, reason: "empty-message" };
  return { shouldReply: true, reason: "directly-addressed" };
}
