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
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  console.log("[whisper] response status:", res.status);
  if (!res.ok) throw new Error(`Whisper error: ${res.status} ${await res.text()}`);
  const json = await res.json() as { text: string };
  return json.text;
}
