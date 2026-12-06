export interface Entry {
  id: string;
  created_at: string;
  updated_at: string;
  audio_duration_ms: number;
  raw_transcript: string | null;
  polished_entry: string | null;
  title: string | null;
  tag: "life" | "trip" | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
  // null on entries made before the processing pipeline tracked state.
  status: EntryStatus | null;
  // Saved recording, kept until the entry is fully written.
  audio_path: string | null;
}

// processing: still needs transcribing and/or writing; retried automatically.
// failed: hit an error that retrying won't fix (e.g. a bad API key).
export type EntryStatus = "processing" | "done" | "failed";
