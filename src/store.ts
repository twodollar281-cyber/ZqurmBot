import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname } from "node:path";
import { emptyProfile, updateProfile } from "./analyzer.js";
import type { GroupProfile, MessageInput } from "./types.js";

type StoredMessage = { groupId: string; participantId: string; text: string; timestamp: number };
type DatabaseFile = { profiles: Record<string, ReturnType<typeof emptyProfile>>; messages: StoredMessage[] };

export class Store {
  private data: DatabaseFile = { profiles: {}, messages: [] };
  private path: string;

  constructor(path: string) {
    this.path = path;
    mkdirSync(dirname(path), { recursive: true });
    try {
      const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<DatabaseFile>;
      this.data.profiles = parsed.profiles ?? {};
      this.data.messages = parsed.messages ?? [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw new Error(`Cannot read bot database at ${path}: ${String(error)}`);
      }
    }
  }

  private persist(): void {
    const temporary = `${this.path}.tmp`;
    writeFileSync(temporary, JSON.stringify(this.data), "utf8");
    renameSync(temporary, this.path);
  }

  record(message: MessageInput): GroupProfile {
    const old = this.getProfile(message.groupId);
    const next = updateProfile(old, message);
    this.data.profiles[message.groupId] = {
      messagesSeen: next.messagesSeen,
      humorScore: next.humorScore,
      formalityScore: next.formalityScore,
      commonWords: next.commonWords
    };
    this.data.messages.push({
      groupId: message.groupId,
      participantId: message.participantId,
      text: message.text.slice(0, 500),
      timestamp: message.timestamp ?? Date.now()
    });
    const counts = new Map<string, number>();
    for (let i = this.data.messages.length - 1; i >= 0; i--) {
      const id = this.data.messages[i].groupId;
      const count = counts.get(id) ?? 0;
      if (count >= 20) this.data.messages.splice(i, 1);
      else counts.set(id, count + 1);
    }
    this.persist();
    return { groupId: message.groupId, ...next };
  }

  getRecentContext(groupId: string): Array<{ participantId: string; text: string }> {
    return this.data.messages
      .filter(message => message.groupId === groupId)
      .slice(-12)
      .map(({ participantId, text }) => ({ participantId, text }));
  }

  getProfile(groupId: string): GroupProfile {
    const profile = this.data.profiles[groupId];
    return profile ? { groupId, ...profile } : { groupId, ...emptyProfile() };
  }

  close(): void {
    this.persist();
  }
}
