import * as SQLite from "expo-sqlite";
import { File } from "expo-file-system";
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
  // Columns added after the first release; ALTER only when they're missing.
  const cols = db.getAllSync<{ name: string }>(`PRAGMA table_info(entries)`).map((c) => c.name);
  if (!cols.includes("status")) db.execSync(`ALTER TABLE entries ADD COLUMN status TEXT`);
  if (!cols.includes("audio_path")) db.execSync(`ALTER TABLE entries ADD COLUMN audio_path TEXT`);
}

export function insertEntry(
  entry: Pick<Entry, "id" | "created_at" | "updated_at" | "audio_duration_ms" | "audio_path">,
) {
  db.runSync(
    `INSERT INTO entries (id, created_at, updated_at, audio_duration_ms, audio_path, status, tag)
     VALUES (?, ?, ?, ?, ?, 'processing', 'life')`,
    [entry.id, entry.created_at, entry.updated_at, entry.audio_duration_ms, entry.audio_path]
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
  const row = db.getFirstSync<{ audio_path: string | null }>(`SELECT audio_path FROM entries WHERE id = ?`, [id]);
  if (row?.audio_path) {
    try {
      const f = new File(row.audio_path);
      if (f.exists) f.delete();
    } catch (e) {
      console.warn("[db] failed to delete audio:", e);
    }
  }
  db.runSync(`DELETE FROM entries WHERE id = ?`, [id]);
}

export function getEntry(id: string): Entry | null {
  return db.getFirstSync<Entry>(`SELECT * FROM entries WHERE id = ?`, [id]);
}

export function getProcessingEntries(): Entry[] {
  return db.getAllSync<Entry>(`SELECT * FROM entries WHERE status = 'processing' ORDER BY created_at ASC`);
}

export function getAllEntries(): Entry[] {
  return db.getAllSync<Entry>(`SELECT * FROM entries ORDER BY created_at DESC`);
}
