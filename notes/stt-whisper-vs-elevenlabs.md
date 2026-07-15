# Speech-to-Text: Whisper vs ElevenLabs Scribe

Working notes comparing the two transcription providers for the journal app.
Transcription lives in `services/` — `elevenlabs.ts` (active) and `whisper.ts` (fallback, not wired up).

## Setup

| | Whisper | ElevenLabs Scribe |
|---|---|---|
| Model | `whisper-1` | `scribe_v2` |
| Endpoint | `POST https://api.openai.com/v1/audio/transcriptions` | `POST https://api.elevenlabs.io/v1/speech-to-text` |
| Auth | `Authorization: Bearer <key>` | `xi-api-key: <key>` |
| Env var | `EXPO_PUBLIC_OPENAI_API_KEY` | `EXPO_PUBLIC_ELEVENLABS_API_KEY` |
| Vocabulary biasing | `prompt` field (repurposed prior-context hack) | `keyterms` repeated form fields (purpose-built) |

## Pricing

| Option | Rate | Notes |
|---|---|---|
| Whisper `whisper-1` | $0.006/min = **$0.36/hr** | baseline |
| Scribe v2 (batch) | **$0.22/hr** | ~40% cheaper than Whisper |
| Scribe v2 + keyterms | $0.22 + $0.05 = **$0.27/hr** | keyterms add a ~20% surcharge, per request |
| Scribe v2 Realtime | $0.39/hr | streaming; not used here |

At journaling volume the absolute cost either way is a fraction of a cent per entry.

## Latency (measured, same-device)

Grep Metro logs for `[stt-timing]`. Numbers are total wall-clock from call to parsed result.

| Provider | Clip length | Time | Notes |
|---|---|---|---|
| Scribe v2 (no keyterms) | ~20s sample | **1888 ms** | 2026-07-15, transcription_id `zleH6qtuKDLXkFkYBGsz` — fastest |
| Scribe v2 (keyterms on) | ~same sample | **2328 ms** | 2026-07-15, transcription_id `cm5NqfRPVVlEddjy4Brq` (prior run 2164 ms) |
| Whisper (no prompt) | ~same sample | **2999 ms** | 2026-07-15 — slowest |

Ordering: **Scribe no-keyterms (1888) < Scribe keyterms (2328) < Whisper (2999)**.
Keyterms add ~440 ms; even so, Scribe+keyterms is still ~670 ms faster than bare Whisper.

> Note: latency scales with clip length, so compare on the *same* recording for a fair read.
> The most reliable comparison is a same-audio head-to-head (see "How to test").

## Keyterms (Scribe only)

- Current list: `Blockit, SF, San Francisco, padel, padel court`.
- Each keyterm: max 5 words, < 50 chars, no `< > { } [ ] \` chars.
- Must be sent as **repeated** `keyterms` form fields, NOT a JSON-stringified array
  (a stringified array is read as one over-length keyterm → 400).
- Empty list = no keyterms sent = no surcharge.

## Accuracy observations (fill in from real recordings)

Test the words where models diverge (proper nouns, homophones, noisy/rambly speech):

### Sample recording — 2026-07-15 (same script, all three runs)

**A. Scribe v2, keyterms ON** — id `cm5NqfRPVVlEddjy4Brq`
> ...I like to play **padel**... I live in **San Francisco, SF**... founding engineer at
> **Blockit**... watched **Iga versus Ayala** play...

**B. Scribe v2, no keyterms** — id `zleH6qtuKDLXkFkYBGsz`
> ...I like to play **paddle**... I live in **SF**... founding engineer at **Blockit**...
> watched **Swiatek Iga and Iala** play...

**C. Whisper, no prompt**
> ...I like to play **paddle**... I live in **SF**... founding engineer at **Blockit**...
> watched **Svantek, Iga, and Iyala** play...

| Term | A: Scribe +keyterms | B: Scribe no-keyterms | C: Whisper no-prompt |
|---|---|---|---|
| padel | ✅ "padel" | ❌ "paddle" | ❌ "paddle" |
| SF | ✅ "SF" | ✅ "SF" | ✅ "SF" |
| San Francisco | ✅ "San Francisco" | ❌ dropped | ❌ dropped |
| Blockit | ✅ | ✅ | ✅ |
| Wimbledon | ✅ | ✅ | ✅ |
| player names | ⚠️ "Iga versus Ayala" | ⚠️ "Swiatek Iga and Iala" | ⚠️ "Svantek, Iga, and Iyala" |

### Comparison 1 — bare models, no biasing (B vs C)
Scribe-no-keyterms vs Whisper-no-prompt, apples to apples:
- **Accuracy is basically a tie.** Both miss "padel" → "paddle", both drop "San Francisco"
  → "SF", both get Blockit/Wimbledon. On the player name, Scribe's "Swiatek" is closer to
  Świątek than Whisper's "Svantek" — slight edge Scribe.
- **Latency: Scribe wins clearly** — 1888 ms vs 2999 ms (~37% faster).
- → With no biasing, Scribe ≈ Whisper on accuracy but noticeably faster (and cheaper per hr).

### Comparison 2 — what keyterms actually do (A vs B, isolated)
Same model (Scribe v2), keyterms the only variable:
- **"padel" is the keyterm win, now confirmed:** no-keyterms → "paddle", keyterms → "padel".
  This was the open question — keyterms genuinely fix it.
- **"San Francisco"** also recovered with the keyterm (no-keyterms collapsed it to "SF").
- **"Blockit" needs no keyterm** — correct in every run.
- **Player names** (not in the list) unaffected — and arguably slightly worse with keyterms
  on ("Iga versus Ayala" lost "Swiatek"), likely just model variance.
- **Cost of keyterms:** +~440 ms latency and the ~20% surcharge.

### Bottom line
- Moving Whisper → Scribe is a win on **speed + cost** even with no keyterms; accuracy is a wash.
- **Keyterms earn their keep for "padel"** (and "San Francisco") specifically. If those words
  matter to you, turn keyterms back on; the cost is small (~440 ms + 20%).
- "Blockit" can come out of the keyterm list — it's never wrong without it.
- Consider adding recurring proper nouns (e.g. tennis players) to keyterms if they keep failing.

## How to test

- **Quick, per-provider:** swap the import in `app/record.tsx`
  (`../services/elevenlabs` ↔ `../services/whisper`), record, read `[stt-timing]` + `[scribe]/[whisper] transcript:` logs.
- **Fair head-to-head:** run both on the *same* audio file (would need a temporary debug path
  in `record.tsx` that calls both `transcribe`s on the same `audioUri`; doubles cost per test).
- **No code:** ElevenLabs dashboard → Speech to Text playground. Upload a real `.m4a` from the app,
  pick Scribe v2, add keyterms, compare against Whisper output.

## Get Transcript endpoint (retrieve a stored transcript by ID)

```
GET https://api.elevenlabs.io/v1/speech-to-text/transcripts/{transcription_id}
xi-api-key: <key>
```

- Needs a real `transcription_id` (the convert response's id, if present — we now log it as
  `[scribe] transcription_id: ...`).
- The convert call already returns the transcript inline (`text`), so this GET is mainly for
  re-fetching a previously generated transcript, not needed for the normal flow.

## Sources
- ElevenLabs STT docs: https://elevenlabs.io/docs/overview/capabilities/speech-to-text
- Create transcript: https://elevenlabs.io/docs/api-reference/speech-to-text/convert
- Get transcript: https://elevenlabs.io/docs/api-reference/speech-to-text/get
- API pricing: https://elevenlabs.io/pricing/api
