import { getAnthropicKey } from "./apiKeys";
import { buildSystemPrompt } from "./prompts";

export async function rewriteEntry(transcript: string): Promise<{ entry: string; title: string }> {
  const apiKey = getAnthropicKey();
  if (!apiKey) throw new Error("Anthropic API key not set.");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: buildSystemPrompt(),
      messages: [{ role: "user", content: transcript }],
    }),
  });

  if (!res.ok) throw new Error(`Claude error: ${res.status} ${await res.text()}`);
  const json = await res.json() as { content: { type: string; text: string }[] };
  const raw = json.content.find((b) => b.type === "text")?.text ?? "";
  const text = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  return JSON.parse(text);
}
