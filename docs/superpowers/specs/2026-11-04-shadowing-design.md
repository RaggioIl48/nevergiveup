# Shadowing section — design

## Intent
Shadowing (listen to a native speaker and repeat almost at the same time) is one of the most effective ways
to improve pronunciation, rhythm and intonation. Upword's friends (Spanish speakers, A2 → B2, aiming at
TOEFL/IELTS) get a dedicated **Shadowing** section in Practice that uses **real human recordings**, not
synthetic voices, cut into sentences they can loop, slow down, record themselves on and compare.

The owner chose real audio (over the app's Kokoro voices) and, of the real-audio options, a **library of
free-licensed recordings hosted inside the app** (over YouTube links).

## Goals
- A Practice row "Shadowing" opening a library of real recordings grouped by level (A2, B1, B2).
- Each item is practised sentence by sentence: play, loop, slow down, record yourself, compare.
- Works on iPhone Safari (the friends' main device): no YouTube embeds, no reliance on speech recognition.
- Progress (which items were completed) and XP are stored and survive Render redeploys (Gist backup).
- All content is legally reusable and credited.

## Non-goals (v1)
- Pitch/intonation graphs or waveform drawing (wavesurfer.js, pitchy) — possible later.
- Paid pronunciation-scoring APIs (Speechace, SpeechSuper, Azure): cost and they send learners' voices away.
- User-added material (YouTube or uploads).
- Uploading or storing learners' recordings on the server.

## Anti-goals
- Content whose licence does not allow redistribution (manythings.org MP3 set is CC BY-NC-ND; Tatoeba
  recordings with NC or no licence; VOA stories containing AP/Reuters/AFP material).
- A flow that only works in Chrome desktop.

## Sources (decided)
- **VOA Learning English** — text, MP3 and photos are public domain; credit "VOA Learning English".
  Real US presenters at learner pace, full transcripts. Level 1 stories → A2/B1, Level 2 and "As It Is" → B1/B2.
  Each article page exposes the MP3 (`voa-audio.voanews.eu/...mp3`) and the transcript. Skip any story
  that credits AP, Reuters or AFP.
- **Tatoeba** — single English sentences recorded by real people (`sentences_with_audio` export lists the
  licence per recording). Only **CC BY** (and CC0) recordings; credit speaker + licence. Used for A2
  "short sentences" sets.

## Content (builder's call within these bounds)
- ~24 VOA excerpts (8 per level A2/B1/B2), each 4–8 sentences, ~30–60 s, varied topics close to exam themes
  (science, history, health, society, environment, culture).
- ~6 Tatoeba sets of 8 short sentences each for A2 (everyday language).
- Each item: id, level, title, topic, source + credit line + original URL, sentences `[{text, file}]`.
  Sentence clips are separate MP3 files (mono, ~48 kbps) in `public/audio/shadow/`.
- Total size target: ≤ 40 MB.

## Building the content (offline tooling, like 01-TOOLS/VOICES)
`01-TOOLS/SHADOWING/`:
1. Fetch the chosen VOA pages: MP3 + transcript; check credits for AP/Reuters/AFP.
2. Pick an excerpt (first N paragraphs), split into sentences.
3. Align sentences to audio with Whisper word timestamps (transformers.js in Node, runs locally, free) and
   cut each sentence with a small lead-in/tail (~150 ms) — the "buffer" idea from shadow-reading.
4. Tatoeba: download the export, filter English + CC BY/CC0, pick sentences by length/vocabulary level,
   fetch their MP3s.
5. Write `content/shadowing.js` (data + credits) and the clips. Resumable, like the Kokoro generator.
Tooling and caches stay out of the Docker image (`.dockerignore` already excludes `01-TOOLS`).

## The learner's flow (idea from shadow-reading's Listen → Read → Shadow → Record loop)
Library screen: level filter chips (default = the learner's level), cards with title, topic, level, length,
and a check mark when completed.

Item screen, one sentence at a time (progress "3 / 6"):
1. **Listen** — the whole excerpt once, text hidden (optional "Show text").
2. **Shadow, sentence by sentence** — sentence shown; buttons: Play, Loop (repeats with a short pause),
   Speed 0.75× / 1×, **Record** (MediaRecorder, kept only in memory), **Compare** (plays original then
   your recording back to back). If speech recognition is available, a word-match % is shown as a hint;
   it never blocks progress.
3. **Full shadow** — play the whole excerpt while recording yourself speaking along; then Compare.
4. **Self-check** — "How close were you?" (3 options); finishing gives XP.
In steps 2–3 a hint recommends headphones: on a phone speaker the recording would also capture the original.
If MediaRecorder or the microphone is unavailable, Record/Compare hide and the item still works as listen-and-repeat.
The app's word lookup (hover/tap definitions) works on the sentence text.

## Server
- New table `shadowing (user_id, item_id, rating, plays, updated_at)`, added to the Gist backup TABLES.
- `POST /api/shadowing {itemId, rating}` → validates item id, upserts, awards XP (first completion more
  than repeats, like lessons), records activity; `GET` returns completed items (or include in profile).

## Credits
Each item shows its source line ("Audio: VOA Learning English (public domain)" / "Audio: <speaker>,
Tatoeba, CC BY 2.0 FR") with a link. A short credits note in the library footer.

## Approaches considered
1. **Hosted library of free-licensed real audio (chosen)** — works on iPhone, precise loops and speed,
   legal; trade-offs: mostly US accent, news/documentary style, +20–40 MB in the repo, credits needed.
2. YouTube-based (like Songs) — most variety and accents; blocked embeds on iPhone, no reliable caption
   timing, imprecise loops, per-video copyright. Rejected for v1.
3. App-generated text with Kokoro voices — easiest, but not real audio. Rejected by the owner.

## Builder's calls (made in this doc, owner may override)
Number of items, exact topics, XP amounts, sentence buffer length, clip bitrate, the 3-step self-check,
and keeping recordings in memory only. XP from Shadowing counts for the weekly leaderboard like any other XP; it does not unlock lessons.

## Testing
- Content test: every item has a credit and a licence from the allowed list, every clip file exists,
  sentence counts match.
- Server test: `/api/shadowing` validates ids, awards XP once-heavy then light, rows are in the backup.
- Browser check on a narrow (iPhone-size) viewport: play, loop, speed, record/compare flow.
