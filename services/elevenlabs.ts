import { fetch } from "expo/fetch";
import { File } from "expo-file-system";
import { getElevenLabsKey } from "./apiKeys";
import { retry } from "./retry";

const MODEL = "scribe_v2";
// Bias transcription toward names/terms that are otherwise easy to mangle.
const KEYTERMS = ["Blockit", "SF", "San Francisco", "padel", "padel court"];

export async function transcribe(audioUri: string): Promise<string> {
  const apiKey = getElevenLabsKey();
  console.log("[scribe] API key present:", !!apiKey);
  if (!apiKey) throw new Error("ElevenLabs API key not set.");

  const audioFile = new File(audioUri);
  console.log("[scribe] file exists:", audioFile.exists, "uri:", audioUri);

  const started = Date.now();
  const json = await retry(async () => {
    // FormData is single-use, so rebuild it on each attempt.
    const form = new FormData();
    form.append("file", audioFile as any);
    form.append("model_id", MODEL);
    // Each keyterm must be its own repeated field, not a JSON-encoded array —
    // a single stringified array is read as one (over-length) keyterm.
    // Only sent when non-empty; keyterms incur a ~20% surcharge per request,
    // so an empty list means no keyterms and no surcharge.
    KEYTERMS.filter((t) => t.trim()).forEach((term) =>
      form.append("keyterms", term),
    );

    console.log("[scribe] uploading to ElevenLabs...");
    const attemptStart = Date.now();
    const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: form,
    });

    console.log(
      `[scribe] response status: ${res.status} (${Date.now() - attemptStart}ms)`,
    );
    if (!res.ok)
      throw new Error(`Scribe error: ${res.status} ${await res.text()}`);
    return (await res.json()) as { text: string; transcription_id?: string };
  });

  console.log(`[stt-timing] scribe (${MODEL}): ${Date.now() - started}ms`);
  console.log(
    "[scribe] transcription_id:",
    json.transcription_id ?? "(none in response)",
  );
  console.log("[scribe] transcript:", json.text);
  return json.text;
}
