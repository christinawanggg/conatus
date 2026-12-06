import { AppState } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { getEntry, getProcessingEntries, updateEntry } from "../db";
import { transcribe } from "./transcribe";
import { rewriteEntry } from "./claude";
import { PermanentError, isRetryable } from "./retry";

// Recordings land in the cache folder, which iOS may clear. Pending ones are
// moved here so they survive until the entry has been written.
const pendingDir = new Directory(Paths.document, "pending-audio");

export function saveRecording(tempUri: string, entryId: string): string {
  if (!pendingDir.exists) pendingDir.create({ idempotent: true });
  const dest = new File(pendingDir, `${entryId}.m4a`);
  new File(tempUri).moveSync(dest); // move() became async in expo-file-system 56
  return dest.uri;
}

function deleteAudio(uri: string | null) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch (e) {
    console.warn("[pipeline] failed to delete audio:", e);
  }
}

const listeners = new Set<() => void>();
export function onEntriesChanged(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const notify = () => listeners.forEach((cb) => cb());

// One run per entry at a time, so the record screen and the foreground
// resume never transcribe the same recording twice.
const inFlight = new Map<string, Promise<void>>();

export function processEntry(id: string): Promise<void> {
  const running = inFlight.get(id);
  if (running) return running;
  const run = doProcess(id).finally(() => inFlight.delete(id));
  inFlight.set(id, run);
  return run;
}

// Each step is saved as soon as it finishes, so a retry picks up where the
// last attempt stopped instead of paying to transcribe again.
async function doProcess(id: string): Promise<void> {
  let entry = getEntry(id);
  if (!entry || entry.status !== "processing") return;
  try {
    if (!entry.raw_transcript) {
      if (!entry.audio_path) throw new PermanentError("No recording saved for this entry.");
      const raw_transcript = await transcribe(entry.audio_path);
      updateEntry(id, { raw_transcript });
      entry = { ...entry, raw_transcript };
      notify();
    }
    const { entry: polished_entry, title } = await rewriteEntry(entry.raw_transcript!);
    updateEntry(id, { polished_entry, title, status: "done", audio_path: null });
    deleteAudio(entry.audio_path);
    notify();
  } catch (e) {
    // Retryable errors leave the entry as "processing" for the next resume.
    if (!isRetryable(e)) {
      updateEntry(id, { status: "failed" });
      notify();
    }
    throw e;
  }
}

export async function resumeProcessing(): Promise<void> {
  for (const e of getProcessingEntries()) {
    await processEntry(e.id).catch((err) => console.warn("[pipeline] resume failed:", err?.message));
  }
}

// iOS pauses JS when the app is in the background, which kills in-flight
// requests. Pick unfinished entries back up on launch and on every return
// to the foreground.
export function startBackgroundResume(): () => void {
  resumeProcessing();
  const sub = AppState.addEventListener("change", (state) => {
    if (state === "active") resumeProcessing();
  });
  return () => sub.remove();
}
