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
}
