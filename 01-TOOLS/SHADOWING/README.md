# SHADOWING — real-voice library builder

Builds the Shadowing section's content: real human recordings cut into sentence clips.

| Source | What | Licence | Credit shown |
|---|---|---|---|
| [VOA Learning English](https://learningenglish.voanews.com/p/6861.html) | Stories read by VOA presenters | Public domain (VOA's own text and audio) | "Audio: VOA Learning English (public domain)" |
| [Tatoeba](https://tatoeba.org/en/downloads) | Single sentences recorded by contributors | Only CC BY 4.0 / CC0 1.0 recordings | "Audio: <speakers>, Tatoeba, <licence>" |

Rules: skip VOA stories that credit AP, Reuters or AFP (not public domain); never use Tatoeba recordings
licensed NC, ND or without a licence; never use the manythings.org MP3 set (CC BY-NC-ND).

## Rebuild

```bash
cd 01-TOOLS/SHADOWING
npm install
# Tatoeba exports (≈30 MB download, ≈180 MB unpacked) into downloads/:
curl -L -o downloads/swa.tar.bz2 https://downloads.tatoeba.org/exports/sentences_with_audio.tar.bz2
curl -L -o downloads/eng.tsv.bz2 https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2
(cd downloads && tar xjf swa.tar.bz2 && bunzip2 -kf eng.tsv.bz2)
node build.mjs
```

`build.mjs` reads `sources.json`, downloads each story's MP3, transcribes it with Whisper
(`onnx-community/whisper-base_timestamped`, local, free) to get word timestamps, aligns the story's first
sentences (`align.mjs`) and writes `public/audio/shadow/<id>-<n>.mp3` (mono, 48 kbps) plus
`content/shadowing-data.js`. It is resumable: delete a clip to regenerate it.

- `scout.mjs <zone[:page]> …` lists candidate VOA stories with a readability score (Flesch–Kincaid);
  levels in `sources.json` follow that ranking (lowest → A2, highest → B2).
- `node --test align.test.mjs` tests sentence splitting, alignment and clip cutting.
