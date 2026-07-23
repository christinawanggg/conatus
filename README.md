# Conatus

> *Conatus* (Latin) — the innate drive to persist, grow, and be fully oneself. Journaling is that same impulse made visible: getting your thoughts out of your head and into the world, as honestly as you can.

A voice-first journaling app for iOS. Tap to record, and Conatus transcribes your audio, polishes it into a readable entry, and saves it — all on-device.

## How it works

1. **Record** — tap the button and speak for up to 10 minutes
2. **Transcribe** — audio is sent to ElevenLabs Scribe
3. **Polish** — the transcript is rewritten by Claude into a clean journal entry with a title
4. **Save** — entry (with optional location) is stored locally in SQLite

## Stack

- **Expo** (SDK 54) + **Expo Router**
- **expo-audio** for recording
- **expo-sqlite** for local storage
- **ElevenLabs Scribe** for transcription
- **Anthropic Claude** (`claude-sonnet-4-6`) for entry rewriting
- **EAS Build** for distribution

## Setup

```bash
npm install
```

Create a `.env` file (or set keys in-app via Settings):

```
OPENAI_API_KEY=...
ANTHROPIC_API_KEY=...
```

```bash
npm start        # Expo dev server
npm run ios      # run on iOS simulator
```

API keys can also be entered at runtime in the Settings screen — they're stored securely via `expo-secure-store`.
