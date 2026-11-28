# Reading Buddy

Read aloud with **Reading Buddy**, a friendly fox tutor. Reading Buddy is a phonics tutor for kindergarten (ages 4–6), built from the
*Kindergarten English Reading Tutor* PRD and the "Sunset Pop" (Mango) brand kit by Pathwise Academy.

Reading Buddy speaks with **Inworld TTS** and checks the child's reading with **Inworld STT**. Every reply is a scripted,
child-safe line: there is no open-ended AI chat.

## What's in the MVP

- **Stages 1–4:** letter sounds → blending CVC words → digraphs (sh, ch, th, ck) → tricky sight words (48 items).
- **Lesson loop:** Reading Buddy greets the child by name, models new items, the child taps the mic and reads, and Reading Buddy gives
  kind feedback. A child gets up to 2 retries, then Reading Buddy says it with them and moves on. Lessons have 10 items,
  with stars and a sticker at the end.
- **Mastery:** an item is learned once it's read correctly on two different days. A stage unlocks the next at 80%.
  Missed items come back in the next lesson's review.
- **Grown-ups area** (hold-to-enter gate): add readers with consent, see progress, see words to practise at home,
  delete a reader.
- **Five voices for Reading Buddy:** grown-ups pick Helen (British teacher), Shu (Singaporean), Timothy (American tutor),
  Poppy (young girl) or Archie (young boy) for each reader, with a Hear button to preview. Set in `lib/voices.ts`;
  the server only accepts these five.
- **Demo mode:** with no Inworld key, the app uses the device's built-in voice and speech recognition (best in Chrome),
  so you can try it straight away.

## Run it

```bash
npm install
cp .env.example .env.local   # paste your Inworld key
npm run dev                  # http://localhost:3000
npm test                     # scoring unit tests
```

## Deploy on Vercel

1. Import this repo in Vercel (framework preset: Next.js).
2. Add `INWORLD_API_KEY` (the Base64 key from Inworld Portal → Settings → API Keys) under Environment Variables.
   Optional: `INWORLD_TTS_MODEL` (default `inworld-tts-2`),
   `INWORLD_STT_MODEL` (default `inworld/inworld-stt-1`).
3. Deploy. The microphone needs HTTPS, which Vercel provides.

## How it fits together

```
Tablet (Next.js pages) ──text──▶ /api/tts ──────────▶ Inworld TTS (inworld-tts-2, MP3)
                       ──WAV───▶ /api/check-reading ─▶ Inworld STT (inworld-stt-1) → lib/scoring.ts
```

- The Inworld key lives only on the server. Routes check the request comes from the same site and rate-limit by IP.
- The browser records 16 kHz mono WAV (`lib/recorder.ts`) and stops after 1 s of quiet. Clips are never stored.
- `lib/scoring.ts` judges answers: exact or homophone = correct, a known near-miss or one letter off = "so close".
  Letter sounds are scored gently because speech-to-text struggles with lone sounds.
- Progress is kept in the browser (`lib/progress.ts`) for now. The PRD's Supabase tables
  (children, attempts, mastery) are the next step.

## Next steps (from the PRD)

- [ ] Test reading-check accuracy with 5–10 real kindergarten children; tune `accept`/`near` lists in `lib/curriculum.ts`.
- [ ] Pick the Inworld voice (Helen at 1.15x is the default).
- [ ] Supabase auth + database for parent/teacher accounts and syncing across devices; teacher class codes.
- [ ] Replace emoji pictures with illustrated cards; draw the fox's animation set.
- [ ] Move the rate limiter to Vercel KV/Upstash before a public launch.
