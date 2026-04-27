/**
 * S0 spike: audio file → Whisper → Claude → log output
 * Usage: npx ts-node --project spike/tsconfig.json spike/spike.ts <path-to-audio.m4a>
 * Optional: INSTRUCTIONS="make it shorter" to test the additional instructions path
 */

import path from "path";
import { config } from "dotenv";
import axios from "axios";

config({ path: path.resolve(__dirname, "../.env") });

import { transcribe } from "./services/openai";
import { rewrite } from "./services/anthropic";
import { buildSystemPrompt } from "./prompts";

async function main() {
  const audioPath = process.argv[2];
  if (!audioPath) {
    console.error("Usage: npx ts-node --project spike/tsconfig.json spike/spike.ts <path-to-audio.m4a>");
    process.exit(1);
  }

  console.log("Transcribing...");
  const transcript = await transcribe(audioPath);
  console.log("\n--- RAW TRANSCRIPT ---");
  console.log(transcript);

  const systemPrompt = buildSystemPrompt(process.env.INSTRUCTIONS);

  console.log("\nRewriting with Claude...");
  const result = await rewrite(transcript, systemPrompt);
  console.log("\n--- TITLE ---");
  console.log(result.title);
  console.log("\n--- ENTRY ---");
  console.log(result.entry);
}

main().catch((err) => {
  console.error(axios.isAxiosError(err) ? err.response?.data ?? err.message : err);
  process.exit(1);
});
