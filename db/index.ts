import * as SQLite from "expo-sqlite";
import { Entry } from "./types";

const db = SQLite.openDatabaseSync("conatus.db");

export function initDB() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      audio_duration_ms INTEGER NOT NULL,
      raw_transcript TEXT,
      polished_entry TEXT,
      title TEXT,
      tag TEXT,
      location TEXT,
      lat REAL,
      lng REAL
    );
  `);
}

export function insertEntry(entry: Pick<Entry, "id" | "created_at" | "updated_at" | "audio_duration_ms">) {
  db.runSync(
    `INSERT INTO entries (id, created_at, updated_at, audio_duration_ms, tag) VALUES (?, ?, ?, ?, 'life')`,
    [entry.id, entry.created_at, entry.updated_at, entry.audio_duration_ms]
  );
}

export function updateEntry(id: string, fields: Partial<Omit<Entry, "id">>) {
  const merged = { updated_at: new Date().toISOString(), ...fields };
  const entries = Object.entries(merged);
  const setClauses = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, val]) => val);
  db.runSync(`UPDATE entries SET ${setClauses} WHERE id = ?`, [...values, id]);
}

export function deleteEntry(id: string) {
  db.runSync(`DELETE FROM entries WHERE id = ?`, [id]);
}

export function getEntry(id: string): Entry | null {
  return db.getFirstSync<Entry>(`SELECT * FROM entries WHERE id = ?`, [id]);
}

export function getAllEntries(): Entry[] {
  return db.getAllSync<Entry>(`SELECT * FROM entries ORDER BY created_at DESC`);
}
