// Builds the Shadowing library from sources.json: real VOA Learning English stories (public domain) cut into
// sentence clips with Whisper word timestamps, and Tatoeba sentence recordings (CC BY / CC0).
// Writes public/audio/shadow/*.mp3 and content/shadowing-data.js. Resumable: downloads and clips are reused.
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MPEGDecoder } from "mpg123-decoder";
import { pipeline } from "@huggingface/transformers";
import { splitSentences, alignSentences, cutClip } from "./align.mjs";
import { fetchVoa, fetchRetry } from "./voa.mjs";
import { tatoebaSentences } from "./tatoeba.mjs";
import { toMp3 } from "../VOICES/mp3.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../..");
const OUT = join(ROOT, "public/audio/shadow");
const DL = join(HERE, "downloads");
const KBPS = 48;
const MAX_SENTENCES = 6;
const MIN_SENTENCES = 4;
const MAX_SECONDS = 60;
const TRANSCRIBE_SECONDS = 240;
// Spoken programme intros and sign-offs are not part of the story.
const BOILERPLATE = /Words and Their Stories|VOA Learning English|^I[’']m [A-Z][a-z]+ [A-Z][a-z]+\.$/;
mkdirSync(OUT, { recursive: true });
mkdirSync(DL, { recursive: true });

const sources = JSON.parse(readFileSync(join(HERE, "sources.json"), "utf8"));
const decoder = new MPEGDecoder();
await decoder.ready;

async function download(url, file) {
  const path = join(DL, file);
  if (!existsSync(path)) {
    const res = await fetchRetry(url);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  return path;
}

async function decode(path) {
  await decoder.reset(); // async: decoding before it settles fails on every frame
  const { channelData, sampleRate } = decoder.decode(readFileSync(path));
  const mono = channelData.length > 1 ? channelData[0].map((v, i) => (v + channelData[1][i]) / 2) : channelData[0];
  return { pcm: mono, rate: sampleRate };
}

function resample16k(pcm, rate, seconds) {
  const ratio = rate / 16000;
  const n = Math.floor(Math.min(pcm.length, seconds * rate) / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) out[i] = pcm[Math.floor(i * ratio)];
  return out;
}

// Silence trimming for single-sentence recordings.
function trim(pcm, rate, pad = 0.15, level = 0.02) {
  let a = 0;
  let b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < level) a += 1;
  while (b > a && Math.abs(pcm[b]) < level) b -= 1;
  return cutClip(pcm, rate, a / rate, b / rate, pad);
}

const writeClip = (file, pcm, rate) => { if (!existsSync(join(OUT, file))) writeFileSync(join(OUT, file), toMp3(pcm, rate, KBPS)); };

const items = [];
// Items from the previous build whose clips all exist are reused as they are (no Whisper run).
const DATA = join(ROOT, "content/shadowing-data.js");
const previous = existsSync(DATA) ? new Map((await import(pathToFileURL(DATA).href)).shadowingItems.map((i) => [i.id, i])) : new Map();
const complete = (item) => item?.sentences.every((s) => existsSync(join(OUT, s.file)));
let asr = null;

for (const src of sources.voa) {
  const slug = src.url.split("/a/")[1].split("/")[0].replace(/-+$/, "").slice(0, 40).replace(/-+$/, "");
  const id = `v-${slug}`;
  if (complete(previous.get(id))) {
    items.push({ ...previous.get(id), level: src.level, topic: src.topic });
    console.log(`ok   ${id} (kept)`);
    continue;
  }
  try {
    const story = await fetchVoa(src.url);
    if (story.wireCredit) throw new Error("credits a wire service");
    if (!story.mp3Url) throw new Error("no MP3");
    const text = story.paragraphs.filter((p) => !/^(Now,? )?(the )?VOA Learning English|^This is (the )?VOA/i.test(p)).join(" ");
    let sentences = splitSentences(text).filter((x) => !BOILERPLATE.test(x)).slice(0, MAX_SENTENCES);
    const { pcm, rate } = await decode(await download(story.mp3Url, `${id}.mp3`));
    asr ||= await pipeline("automatic-speech-recognition", "onnx-community/whisper-base_timestamped", { dtype: "fp32" });
    const heard = await asr(resample16k(pcm, rate, TRANSCRIBE_SECONDS), { return_timestamps: "word", chunk_length_s: 30, stride_length_s: 5, language: "english" });
    // The first word after music often carries the music's length; keep it to a plausible duration.
    const words = heard.chunks.map((c) => ({ text: c.text, start: Math.max(c.timestamp[0], c.timestamp[1] - 0.8), end: c.timestamp[1] }));
    let spans = alignSentences(words, sentences);
    spans.forEach((sp, n) => { if (sp.end - sp.start < 0.15 * sentences[n].split(/\s+/).length) throw new Error(`sentence ${n + 1} is too short in the audio`); });
    while (sentences.length > MIN_SENTENCES && spans[spans.length - 1].end - spans[0].start > MAX_SECONDS) {
      sentences = sentences.slice(0, -1);
      spans = spans.slice(0, -1);
    }
    const clips = sentences.map((s, n) => {
      const file = `${id}-${n + 1}.mp3`;
      writeClip(file, cutClip(pcm, rate, spans[n].start, spans[n].end), rate);
      return { text: s, file };
    });
    items.push({ id, level: src.level, title: story.title, topic: src.topic, kind: "story", credit: "Audio: VOA Learning English (public domain)", licence: "Public domain (VOA)", sourceUrl: src.url, sentences: clips });
    console.log(`ok   ${id} (${clips.length} sentences, ${Math.round(spans[clips.length - 1].end - spans[0].start)} s)`);
  } catch (e) {
    console.log(`SKIP ${id}: ${e.message}`);
  }
}

for (const [k, set] of sources.tatoeba.entries()) {
  const id = `t-${k + 1}`;
  const rows = tatoebaSentences(set.ids);
  const clips = [];
  for (const [n, row] of rows.entries()) {
    const file = `${id}-${n + 1}.mp3`;
    if (!existsSync(join(OUT, file))) {
      const { pcm, rate } = await decode(await download(row.mp3Url, `tatoeba-${row.id}.mp3`));
      writeClip(file, trim(pcm, rate), rate);
    }
    clips.push({ text: row.text, file });
  }
  const speakers = [...new Set(rows.map((r) => r.speaker))];
  const licence = rows.some((r) => r.licence !== "CC0 1.0") ? "CC BY 4.0" : "CC0 1.0";
  items.push({ id, level: "A2", title: set.title, topic: "Everyday English", kind: "sentences", credit: `Audio: ${speakers.join(", ")} on Tatoeba, ${licence}, trimmed · Text: Tatoeba (CC BY 2.0 FR)`, licence, sourceUrl: `https://tatoeba.org/en/sentences/show/${set.ids[0]}`, sentences: clips });
  console.log(`ok   ${id} ${set.title}`);
}

writeFileSync(DATA,
  `// Generated by 01-TOOLS/SHADOWING/build.mjs from sources.json. Do not edit by hand.\nexport const shadowingItems = ${JSON.stringify(items, null, 2)};\n`);
const bytes = readdirSync(OUT).reduce((n, f) => n + statSync(join(OUT, f)).size, 0);
const per = Object.fromEntries(["A2", "B1", "B2"].map((l) => [l, items.filter((i) => i.level === l).length]));
console.log(`Finished: ${items.length} items ${JSON.stringify(per)}, ${(bytes / 1048576).toFixed(1)} MB`);
