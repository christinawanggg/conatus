# Conatus

> *Conatus* (Latin) — the innate drive to persist, grow, and be fully oneself. Journaling is that same impulse made visible: getting your thoughts out of your head and into the world, as honestly as you can.

A voice-first journaling app for iOS. Tap to record, and Conatus transcribes your audio, polishes it into a readable entry, and saves it — all on-device.

## How it works

1. **Record** — tap the button and speak for up to 10 minutes
2. **Transcribe** — audio is sent to OpenAI `gpt-transcribe`
3. **Polish** — the transcript is rewritten by Claude into a clean journal entry with a title
4. **Save** — entry (with optional location) is stored locally in SQLite. The recording and entry are saved before any network call; if a request fails or the app is backgrounded, the entry shows as "processing..." and finishes automatically when the app is next opened.

## Stack

- **Expo** (SDK 54) + **Expo Router**
- **expo-audio** for recording
- **expo-sqlite** for local storage
- **OpenAI `gpt-transcribe`** for transcription
- **Anthropic Claude** (`claude-sonnet-4-6`) for entry rewriting
- **EAS Build** for distribution

## Setup

```bash
npm install
```

Create a `.env` file:

```
EXPO_PUBLIC_OPENAI_API_KEY=...
EXPO_PUBLIC_ANTHROPIC_API_KEY=...
```

```bash
npm start        # Expo dev server
npm run ios      # run on iOS simulator
```

Note: `EXPO_PUBLIC_` values are bundled into the app's JavaScript, so anyone with the app build can extract them. Fine for a personal build; set spend limits on both keys.
