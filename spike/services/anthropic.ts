import axios from "axios";

export interface RewriteResult {
  entry: string;
  title: string;
}

export async function rewrite(transcript: string, systemPrompt: string): Promise<RewriteResult> {
  const res = await axios.post<{ content: { type: string; text: string }[] }>(
    "https://api.anthropic.com/v1/messages",
    {
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: transcript }],
    },
    {
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
    }
  );

  const text = res.data.content.find((b) => b.type === "text")?.text ?? "";
  return JSON.parse(text);
}
