import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { emptyProfile, updateProfile } from "./analyzer.js";
import type { GroupProfile, MessageInput } from "./types.js";

export class Store {
  private db: Database.Database;
  constructor(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new Database(path);
    this.db.pragma("journal_mode = WAL");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS group_profiles (
        group_id TEXT PRIMARY KEY, profile_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS recent_context (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id TEXT NOT NULL, participant_id TEXT NOT NULL,
        text TEXT NOT NULL, created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_context_group ON recent_context(group_id, id);
    `);
  }
  record(message: MessageInput): GroupProfile {
    const old = this.getProfile(message.groupId);
    const next = updateProfile(old, message);
    this.db.prepare("INSERT OR REPLACE INTO group_profiles VALUES (?, ?)").run(message.groupId, JSON.stringify(next));
    this.db.prepare("INSERT INTO recent_context(group_id, participant_id, text, created_at) VALUES (?, ?, ?, ?)")
      .run(message.groupId, message.participantId, message.text.slice(0, 500), message.timestamp ?? Date.now());
    this.db.prepare(`DELETE FROM recent_context WHERE group_id = ? AND id NOT IN
      (SELECT id FROM recent_context WHERE group_id = ? ORDER BY id DESC LIMIT 20)`).run(message.groupId, message.groupId);
    return { groupId: message.groupId, ...next };
  }
  getRecentContext(groupId: string): Array<{ participantId: string; text: string }> {
    return this.db.prepare(
      "SELECT participant_id AS participantId, text FROM recent_context WHERE group_id = ? ORDER BY id DESC LIMIT 12"
    ).all(groupId).reverse() as Array<{ participantId: string; text: string }>;
  }
  getProfile(groupId: string): GroupProfile {
    const row = this.db.prepare("SELECT profile_json FROM group_profiles WHERE group_id = ?").get(groupId) as { profile_json: string } | undefined;
    return row ? { groupId, ...JSON.parse(row.profile_json) as ReturnType<typeof emptyProfile> } : { groupId, ...emptyProfile() };
  }
  close() { this.db.close(); }
}
