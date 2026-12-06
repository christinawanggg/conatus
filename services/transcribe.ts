import { fetch } from "expo/fetch";
import { File } from "expo-file-system";
import { getOpenAIKey } from "./apiKeys";
import { HttpError, PermanentError, retry } from "./retry";

// gpt-transcribe replaced whisper-1 / gpt-4o-transcribe (both shut down 2027-02-26).
// $0.0045/min, vs $0.006/min for whisper-1.
const MODEL = "gpt-transcribe";
const PROMPT = "A personal voice journal entry, casual and rambly.";
// Literal terms the model should expect to hear. Each one on its own line, no < or >.
const KEYWORDS = ["San Francisco", "padel", "padel court", "Javi"];
const TIMEOUT_MS = 90_000;

export async function transcribe(audioUri: string): Promise<string> {
  const apiKey = getOpenAIKey();
  if (!apiKey) throw new PermanentError("OpenAI API key not set.");

  const audioFile = new File(audioUri);
  if (!audioFile.exists) throw new PermanentError(`Audio file missing: ${audioUri}`);

  const started = Date.now();
  const json = await retry(async (signal) => {
    // FormData is single-use, so rebuild it on each attempt.
    const form = new FormData();
    form.append("file", audioFile as any);
    form.append("model", MODEL);
    form.append("prompt", PROMPT);
    form.append("languages[]", "en");
    KEYWORDS.forEach((k) => form.append("keywords[]", k));

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal,
    });
    if (!res.ok) throw new HttpError("Transcription", res.status, await res.text());
    return (await res.json()) as { text: string };
  }, { timeoutMs: TIMEOUT_MS });

  console.log(`[stt-timing] ${MODEL}: ${Date.now() - started}ms`);
  return json.text;
}
