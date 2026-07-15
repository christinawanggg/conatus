import { getAnthropicKey } from "./apiKeys";
import { buildSystemPrompt } from "./prompts";
import { retry } from "./retry";

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1024;
const API_VERSION = "2023-06-01";

export async function rewriteEntry(transcript: string): Promise<{ entry: string; title: string }> {
  const apiKey = getAnthropicKey();
  if (!apiKey) throw new Error("Anthropic API key not set.");

  return retry(async () => {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": API_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: buildSystemPrompt(),
        messages: [{ role: "user", content: transcript }],
      }),
    });

    if (!res.ok) throw new Error(`Claude error: ${res.status} ${await res.text()}`);
    const json = await res.json() as { content: { type: string; text: string }[] };
    const raw = json.content.find((b) => b.type === "text")?.text ?? "";
    const text = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    try {
      return JSON.parse(text) as { entry: string; title: string };
    } catch {
      throw new Error(`Claude returned invalid JSON: ${text.slice(0, 200)}`);
    }
  });
}
