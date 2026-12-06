# Model refresh (2026-12-05)

## Transcription: ElevenLabs Scribe → OpenAI `gpt-transcribe`

OpenAI deprecated `whisper-1`, `gpt-4o-transcribe` and `gpt-4o-mini-transcribe` (notice 2026-08-26,
**shutdown 2027-02-26**). The replacement for recorded files is `gpt-transcribe`.

| Model | Price | Status |
|---|---|---|
| **gpt-transcribe** (now used) | $0.0045/min | current, recommended |
| gpt-4o-mini-transcribe | ~$0.003/min | deprecated, gone 2027-02-26 |
| whisper-1 / gpt-4o-transcribe | $0.006/min | deprecated, gone 2027-02-26 |
| ElevenLabs Scribe v2 (old) | $0.22–0.27/hr (~$0.004/min) | no longer used |

Same endpoint as Whisper (`/v1/audio/transcriptions`). Vocabulary hints go in `keywords[]`
(Whisper's `prompt` trick and Scribe's `keyterms` don't apply). 25 MB file limit; a 10-min
recording at the app's HIGH_QUALITY preset is ~10 MB.

On the Apr 19 sample (3 min): gpt-transcribe 7.3 s vs whisper-1 11.3 s. With keywords it got
"padel" and "San Francisco" right (Whisper said "paddle"/"palace"). Its misses: "Javi" → "hobby"
(now a keyword), "weightless" → "waitlist", and one "FaceTimed" came out with a Devanagari
character. Worth watching on new entries.

**Audio-in models that also write** (`gpt-audio-1.5`, `gpt-audio-mini`, realtime models) can do
transcription + rewrite in one call, but then GPT writes the entry, not Claude, and audio tokens
cost $10–32/M. Claude's API doesn't take audio. Not worth it here.

## Writing: staying on Claude Sonnet 4.6

Sonnet 4.6 is still active (not deprecated). Newer Sonnets are cheaper per token
($2/$10 vs $3/$15 per M) but use a new tokenizer (~30% more tokens) and write longer
entries, so **cost per entry came out the same: ~$0.011 for a 3-min entry**.

Test: same system prompt, 3 transcripts (real Apr 19 + 2 synthetic), 3 runs each, structured outputs.
"sim to 4.6" = word-bigram overlap with the 4.6 outputs (4.6 vs itself shown for reference).

| Config | Apr 19 words | sim to 4.6 (Apr19 / padel / low day) | `!` count | latency (Apr 19) |
|---|---|---|---|---|
| **Sonnet 4.6 (current)** | 374 | 0.64 / 0.69 / 0.82 (self) | ~0 | ~12 s |
| Sonnet 5, thinking off | 429 | 0.31 / 0.41 / 0.69 | 0 | ~9 s |
| Sonnet 5.5, thinking off, effort low | 449 | 0.32 / 0.43 / 0.61 | 1–2 | ~6 s |
| Sonnet 5.5, adaptive, effort low | 457 | 0.32 / 0.41 / 0.60 | 1–2 | ~6 s |
| Sonnet 5.5 + prompt tweak | 428 | 0.32 / 0.34 / 0.54 | 0–1 | ~6 s |
| Sonnet 5 + prompt tweak | 415 | 0.30 / 0.39 / 0.62 | 0–1 | ~8 s |

What the numbers mean in practice:
- **4.6 retells.** It tightens rambling, merges repeated thoughts, reorders slightly
  ("The five wood though? No idea what's going on there."). That's the voice the user likes.
- **5 / 5.5 transcribe-and-tidy.** They keep sentence order and most of the original wording, so
  entries read closer to the raw transcript and run ~15–20% longer.
- **5.5 over-uses exclamation points**, including in the wrong places ("Nothing bad happened!"
  on a sad entry). A prompt tweak reduces it but doesn't close the style gap.
- Without structured outputs, Sonnet 5 returned invalid JSON on every long entry (raw newlines in
  the string). `services/claude.ts` now uses `output_config.format` to rule that out.
- 4.6 is the slowest (~12 s on a 3-min entry vs ~6 s for 5.5).

Re-test if Sonnet 4.6 gets a deprecation notice. Experiment script:
`node --env-file=.env <script>` (not checked in; easy to rebuild from this table).

## Cost per entry (3-min recording)

gpt-transcribe $0.0135 + Sonnet 4.6 ~$0.011 ≈ **$0.025/entry**, or about $0.75/month at one a day.
