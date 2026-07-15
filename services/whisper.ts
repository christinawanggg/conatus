// NOT USED RIGHT NOW — transcription currently goes through ElevenLabs Scribe
// (see services/elevenlabs.ts). Kept around as a fallback / reference.
import { fetch } from "expo/fetch";
import { File } from "expo-file-system";
import { getOpenAIKey } from "./apiKeys";

const WHISPER_PROMPT = "Blockit, SF, San Francisco, padel, padel court";

export async function transcribe(audioUri: string): Promise<string> {
  const apiKey = getOpenAIKey();
  console.log("[whisper] API key present:", !!apiKey);
  if (!apiKey) throw new Error("OpenAI API key not set.");

  const audioFile = new File(audioUri);
  console.log("[whisper] file exists:", audioFile.exists, "uri:", audioUri);

  const form = new FormData();
  form.append("file", audioFile as any);
  form.append("model", "whisper-1");
  form.append("prompt", WHISPER_PROMPT);

  console.log("[whisper] uploading to Whisper API...");
  const started = Date.now();
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  console.log(
    `[whisper] response status: ${res.status} (${Date.now() - started}ms)`,
  );
  if (!res.ok)
    throw new Error(`Whisper error: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { text: string };
  console.log(`[stt-timing] whisper (whisper-1): ${Date.now() - started}ms`);
  console.log("[whisper] transcript:", json.text);
  return json.text;
}
