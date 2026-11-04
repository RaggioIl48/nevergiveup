# Shadowing Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Practice → Shadowing section with real, free-licensed recordings (VOA Learning English + Tatoeba CC BY/CC0) cut into sentences the learner can loop, slow down, record and compare, with progress and XP saved.

**Architecture:** Offline tooling in `01-TOOLS/SHADOWING/` downloads sources, aligns sentences with Whisper word timestamps and writes sentence MP3s to `public/audio/shadow/` plus a generated data module `content/shadowing-data.js`. The client (`src/views/shadowing.js`, `src/recorder.js`) plays clips with one `<audio>` element and records with MediaRecorder in memory. The server adds a `shadowing` table, `/api/shadowing` endpoints and includes the table in the Gist backup.

**Tech Stack:** Node 24 (`node:sqlite`), Express, Vite vanilla JS (`h()` from `src/dom.js`), `@huggingface/transformers` (Whisper, tooling only), `mpg123-decoder` (MP3 → PCM, tooling only), `@breezystack/lamejs` (via `01-TOOLS/VOICES/mp3.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-04-shadowing-design.md`

## Global Constraints
- Allowed licences: `"Public domain (VOA)"`, `"CC BY 2.0 FR"`, `"CC BY 4.0"`, `"CC BY 3.0"`, `"CC0 1.0"`. Nothing NC, ND or unlicensed; no VOA story crediting AP, Reuters or AFP.
- Credit line per item: VOA → `Audio: VOA Learning English (public domain)`; Tatoeba → `Audio: <speaker>, Tatoeba, <licence>`; always with the source URL.
- Levels `A2`, `B1`, `B2`. ~24 VOA excerpts (8 per level), 4–8 sentences, 30–60 s; ~6 Tatoeba A2 sets of 8 sentences.
- Clips: mono MP3 48 kbps, 150 ms lead-in and tail, in `public/audio/shadow/`; total ≤ 40 MB.
- Recordings stay in browser memory only; never uploaded.
- Must work on iPhone Safari: no YouTube; speech recognition only as an optional hint.
- Tooling, `node_modules` and caches never ship (`.dockerignore` already excludes `01-TOOLS`).
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. Microphone denied or no `MediaRecorder` → Record/Compare hidden, item still completable. (Task 5 test)
2. Leaving the screen while recording or looping → mic tracks stopped, audio paused, no loop timer left. (Task 5 test)
3. Same item completed twice → one row, `plays` 2, smaller XP the second time. (Task 4 test)
4. Forged `itemId` or `rating` outside 1..3 → 400, nothing written. (Task 4 test)
5. Restoring a backup made before the `shadowing` table existed → restore succeeds. (Task 4 test)

---

### Task 1: Sentence split, alignment and clip cutting (tooling core)

**Files:**
- Create: `01-TOOLS/SHADOWING/package.json` (deps `@huggingface/transformers`, `mpg123-decoder`, `@breezystack/lamejs`), `01-TOOLS/SHADOWING/.gitignore` (`node_modules/`, `.cache/`, `downloads/`)
- Create: `01-TOOLS/SHADOWING/align.mjs`
- Test: `01-TOOLS/SHADOWING/align.test.mjs`

**Interfaces:**
- Produces: `splitSentences(text: string) -> string[]` — split after `. ! ?` followed by whitespace and a capital or quote; abbreviations `Mr. Mrs. Ms. Dr. St. U.S.` never end a sentence.
- Produces: `alignSentences(words: {text, start, end}[], sentences: string[]) -> {start, end}[]` (seconds). Greedy walk over normalised words (lowercase, punctuation stripped); a sentence may have up to 25% mismatched words; beyond that throws `Error("alignment failed at sentence N")` (N 1-based).
- Produces: `cutClip(pcm: Float32Array, rate: number, start: number, end: number, pad = 0.15) -> Float32Array`, clamped to the buffer.

- [ ] **Step 1: Write failing tests** in `align.test.mjs`:
  - `splitSentences("Mr. Smith left. He came back! Why?")` → `["Mr. Smith left.", "He came back!", "Why?"]`
  - `splitSentences("The U.S. Constitution was written in 1787. It is short.")` has length 2.
  - Words `George(0–.4) Washington(.4–.9) was(.9–1.2) first.(1.2–1.6) He(2–2.1) served.(2.1–2.6)` with sentences `["George Washington was first.", "He served."]` → `[{start:0,end:1.6},{start:2,end:2.6}]`.
  - Same with `"Washingtin"` still aligns; words covering only half of sentence 1 throws `/alignment failed at sentence 1/`.
  - `cutClip(new Float32Array(16000), 16000, 0.5, 0.6).length === Math.round(0.4 * 16000)`.
- [ ] **Step 2:** `node --test 01-TOOLS/SHADOWING/align.test.mjs` → FAIL (module missing).
- [ ] **Step 3:** Implement `align.mjs`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5: Commit** `Shadowing tooling: sentence split, alignment, clip cutting`.

### Task 2: Sources and the build script (generates the content)

**Files:**
- Create: `01-TOOLS/SHADOWING/sources.json` — `{ "voa": [{ "url", "level", "topic", "paragraphs" }], "tatoeba": [{ "title", "ids": [number] }] }`
- Create: `01-TOOLS/SHADOWING/voa.mjs`, `tatoeba.mjs`, `build.mjs`, `README.md` (sources, licences, how to rerun)
- Output: `public/audio/shadow/*.mp3`, `content/shadowing-data.js`

**Interfaces:**
- Consumes: Task 1; `toMp3(samples, rate, kbps)` from `01-TOOLS/VOICES/mp3.mjs` with `kbps = 48`.
- Produces: `fetchVoa(url) -> { title, mp3Url, paragraphs: string[], wireCredit: boolean }` — `mp3Url` is the first `voa-audio.voanews.eu/...mp3` that is not `_hq`; `paragraphs` are the story's `<p>` texts before "Words in This Story"; `wireCredit` is true when the page mentions Associated Press, Reuters or AFP.
- Produces: `tatoebaSentences(ids) -> [{ id, text, speaker, licence, mp3Url }]` from the `sentences_with_audio` and `sentences` exports at `downloads.tatoeba.org/exports/`; audio `https://audio.tatoeba.org/sentences/eng/<id>.mp3`; throws on a licence outside the allowed list.
- Produces: `content/shadowing-data.js` exporting `shadowingItems = [{ id, level, title, topic, kind: "story" | "sentences", credit, licence, sourceUrl, sentences: [{ text, file }] }]`. Ids: VOA `v-<slug from URL path>`, Tatoeba `t-<n>`; files `<id>-<n>.mp3`. VOA: Whisper `onnx-community/whisper-base.en`, `return_timestamps: "word"`, input resampled to 16 kHz; clips cut from the original-rate PCM. Tatoeba: one clip per sentence, re-encoded, no alignment. Resumable (skips existing downloads and clips). Prints items per level and total MB.

- [ ] **Step 1:** Choose sources. From VOA Level 1 (`learningenglish.voanews.com/z/3521`), Level 2 and "As It Is" listings pick 8 stories per level, varied exam-style topics (science, history, health, society, environment, culture), `wireCredit === false`, `paragraphs` giving 4–8 sentences / 30–60 s. Pick 48 everyday Tatoeba sentences (CC BY/CC0, ≤ 12 words) in 6 themed sets. Write `sources.json`.
- [ ] **Step 2:** `cd 01-TOOLS/SHADOWING && npm install && node build.mjs` → finishes, totals printed, ≤ 40 MB.
- [ ] **Step 3:** Listen-check 3 random clips per level in the browser pane: each starts and ends on its sentence. Fix `paragraphs` or drop misaligned items and rebuild.
- [ ] **Step 4: Commit** tooling, `sources.json`, generated data and clips.

### Task 3: Content module and its test

**Files:**
- Create: `content/shadowing.js`
- Test: `test/shadowing.test.js`

**Interfaces:**
- Consumes: `shadowingItems` from `content/shadowing-data.js`.
- Produces: `SHADOW_LEVELS = ["A2", "B1", "B2"]`, `SHADOW_LICENCES` (the allowed list), `shadowingIndex: Map<string, item>`, re-exported `shadowingItems`, `levelFor(userLevel) -> "A2" | "B1" | "B2"` (A1/A2 → A2, B1/B1+ → B1, B2/B2+ → B2, null → A2).

- [ ] **Step 1: Write failing tests:** ids unique; every `level` in `SHADOW_LEVELS`; every `licence` in `SHADOW_LICENCES`; `credit` and `sourceUrl` non-empty; stories have 4–8 sentences, sentence sets exactly 8; every `file` exists in `public/audio/shadow/`; each level has ≥ 6 items; `levelFor("B1+") === "B1"`, `levelFor(null) === "A2"`.
- [ ] **Step 2:** `node --test test/shadowing.test.js` → FAIL.
- [ ] **Step 3:** Implement `content/shadowing.js`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit.**

### Task 4: Server table, endpoints and backup

**Files:**
- Modify: `server/db.js` (new table), `server/backup.js:1` (`"shadowing"` appended to `TABLES`), `server/app.js` (endpoints after `/api/review`)
- Test: `test/api.test.js`, `test/backup.test.js`

**Interfaces:**
- Table `shadowing (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, item_id TEXT NOT NULL, rating INTEGER NOT NULL, plays INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, item_id))`.
- `GET /api/shadowing` → `{ done: { [itemId]: { rating, plays } } }`.
- `POST /api/shadowing { itemId, rating }` → 400 `{ error: "Invalid request" }` unless `shadowingIndex.has(itemId)` and `rating` is 1, 2 or 3; upsert (latest rating, `plays + 1`); XP 15 first time, 5 after, via `addXp(req.user.id, xp, tzOf(req))`; responds `{ ...profile(req.user, offset), gained, plays }`.

- [ ] **Step 1: Write failing tests.** `api.test.js` → `"shadowing: completion, repeat xp and validation"`: register; POST first item with rating 3 → 200, `gained` 15, `plays` 1; again → `gained` 5, `plays` 2; GET returns that rating and plays; `itemId: "nope"` → 400; `rating: 4` → 400; `/api/me` xp up by exactly 20. `backup.test.js` → `"shadowing rows are backed up and old backups restore"`: `dumpDb` output has a `shadowing` array; `restoreDb(openDb(":memory:"), { users: [one user] })` does not throw.
- [ ] **Step 2:** `npm test` → the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit.**

### Task 5: Recorder, library and practice screens

**Files:**
- Create: `src/recorder.js`, `src/views/shadowing.js`
- Modify: `src/main.js:59` (routes `shadowing` → `shadowingView`, `shadow` → `shadowItemView(root, ctx, arg)`), `src/views/tabs.js` practice rows (after Speaking: `["#/shadowing", <icon>, "Shadowing", "Repeat real voices sentence by sentence"]`, icon from `src/icons.js`), `src/styles/components.css`
- Test: `test/recorder.test.js`

**Interfaces:**
- `createRecorder({ getUserMedia, MediaRecorderImpl } = {}) -> { supported, recording, start(): Promise<void>, stop(): Promise<Blob | null>, release(): void }`. Defaults: `navigator.mediaDevices.getUserMedia` and `globalThis.MediaRecorder`. `start()` rejects `Error("mic-denied")` when permission fails; uses `audio/mp4` when `isTypeSupported` allows (iPhone); `release()` stops every track.
- `shadowingView(root, ctx)`: `labFrame(root, ctx, "Shadowing", …)`; level chips defaulting to `levelFor(ctx.me.user.level)`, remembered in `localStorage["shadow-level"]` inside try/catch; cards → `#/shadow/<id>` with title, topic, sentence count and a check when done (`GET /api/shadowing`); credits note at the bottom.
- `shadowItemView(root, ctx, id)`: the spec's flow. (1) Listen: all clips in sequence, text hidden, "Show text". (2) Sentence N/M: Play, Loop (600 ms pause between repeats), Speed 0.75× / 1× (`playbackRate`), Record, Compare (original then recording); word-match hint via `similarity()` from `content/grade.js` only when `canListen` and recognition returns text. (3) Full shadow: all clips in sequence while recording, then Compare. (4) Self-check: "Very close" 3, "Some parts" 2, "Hard to follow" 1 → POST → result with `+gained XP`. Headphones hint in (2) and (3). Credit line and source link on every step. Without recorder support, Record/Compare are not rendered.
- On `hashchange`: pause audio, clear loop timers, `recorder.release()`.

- [ ] **Step 1: Write failing tests** in `recorder.test.js` with fakes: `supported` false without `MediaRecorderImpl`; denied `getUserMedia` → `start()` rejects `mic-denied`; `start` then `stop` resolves the Blob from the fake `dataavailable`; `release()` calls `stop()` on every fake track.
- [ ] **Step 2:** `node --test test/recorder.test.js` → FAIL.
- [ ] **Step 3:** Implement the recorder, views, routes, practice row and CSS (reuse `.lab`, `.key`, `.choice`; new `.shadow-card`, `.shadow-line`, `.shadow-controls` with `flex-wrap: wrap`).
- [ ] **Step 4:** `npm test` → PASS; `npm run build` succeeds.
- [ ] **Step 5: Commit.**

### Task 6: Browser check and push

- [ ] **Step 1:** `preview_start upword`; register a throwaway local user (invite `upword`); mobile viewport 375×812.
- [ ] **Step 2:** Library shows 3 level chips, ≥ 6 cards per level; open one VOA and one Tatoeba item; Play, Loop, Speed and step navigation work; `document.documentElement.scrollWidth <= innerWidth`; no console errors; clip requests return 200.
- [ ] **Step 3:** Complete an item → XP shown; its card shows the check.
- [ ] **Step 4:** Delete the test user, stop the server, reset the viewport.
- [ ] **Step 5:** `npm test` passes; commit; `git push origin main`.
