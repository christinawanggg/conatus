import { fetch } from "expo/fetch";
import { getAnthropicKey } from "./apiKeys";
import { buildSystemPrompt } from "./prompts";
import { HttpError, PermanentError, retry } from "./retry";

// Kept on Sonnet 4.6 on purpose: Sonnet 5 / 5.5 were tested against it
// (notes/model-refresh-2026-12.md) and write noticeably more literal entries.
const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 4096;
const API_VERSION = "2023-06-01";
const TIMEOUT_MS = 60_000;

// Structured outputs guarantee parseable JSON, even for long entries.
const ENTRY_SCHEMA = {
  type: "object",
  properties: { entry: { type: "string" }, title: { type: "string" } },
  required: ["entry", "title"],
  additionalProperties: false,
};

export async function rewriteEntry(transcript: string): Promise<{ entry: string; title: string }> {
  const apiKey = getAnthropicKey();
  if (!apiKey) throw new PermanentError("Anthropic API key not set.");

  return retry(async (signal) => {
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
        output_config: { format: { type: "json_schema", schema: ENTRY_SCHEMA } },
      }),
      signal,
    });

    if (!res.ok) throw new HttpError("Claude", res.status, await res.text());
    const json = (await res.json()) as { stop_reason: string; content: { type: string; text?: string }[] };
    if (json.stop_reason === "refusal") throw new HttpError("Claude", 400, "request was declined");
    const text = json.content.find((b) => b.type === "text")?.text ?? "";
    return JSON.parse(text) as { entry: string; title: string };
  }, { timeoutMs: TIMEOUT_MS });
}
