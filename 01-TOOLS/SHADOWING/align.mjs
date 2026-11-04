// Pure helpers for the Shadowing builder: split a transcript into sentences, find each sentence's time span
// in Whisper's word timestamps, and cut the clip out of the PCM.

const ABBREVIATIONS = ["Mr.", "Mrs.", "Ms.", "Dr.", "St.", "U.S.", "U.K.", "Jr.", "Sr."];
const HOLD = "\u0000";

export function splitSentences(text) {
  let s = String(text).replace(/\s+/g, " ").trim();
  for (const abbr of ABBREVIATIONS) s = s.split(abbr).join(abbr.replace(/\./g, HOLD));
  return s.split(/(?<=[.!?]["”’]?)\s+(?=["“‘A-Z0-9])/).map((x) => x.split(HOLD).join(".").trim()).filter(Boolean);
}

const tokens = (text) => String(text).toLowerCase().replace(/[‘’]/g, "'").split(/[\s\-–—]+/)
  .map((t) => t.replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "")).filter(Boolean);

// Longest common subsequence between the transcript's words and Whisper's words; each sentence then takes
// the span of its matched words, widened over neighbouring unmatched words it is missing.
export function alignSentences(words, sentences, maxMiss = 0.25) {
  const heard = [];
  words.forEach((w, i) => tokens(w.text).forEach((t) => heard.push({ t, i })));
  const target = [];
  sentences.forEach((s, k) => tokens(s).forEach((t) => target.push({ t, k })));
  const n = target.length;
  const m = heard.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let a = n - 1; a >= 0; a -= 1) {
    for (let b = m - 1; b >= 0; b -= 1) {
      L[a][b] = target[a].t === heard[b].t ? L[a + 1][b + 1] + 1 : Math.max(L[a + 1][b], L[a][b + 1]);
    }
  }
  const match = new Array(n).fill(-1);
  for (let a = 0, b = 0; a < n && b < m;) {
    if (target[a].t === heard[b].t) { match[a] = heard[b].i; a += 1; b += 1; } else if (L[a + 1][b] >= L[a][b + 1]) a += 1; else b += 1;
  }
  const spans = [];
  let floor = 0;
  sentences.forEach((_, k) => {
    const idx = target.map((x, a) => a).filter((a) => target[a].k === k);
    const hits = idx.filter((a) => match[a] >= 0);
    if (!idx.length || hits.length / idx.length < 1 - maxMiss) throw new Error(`alignment failed at sentence ${k + 1}`);
    const lead = idx.indexOf(hits[0]);
    const tail = idx.length - 1 - idx.indexOf(hits[hits.length - 1]);
    const first = k === 0 ? match[hits[0]] : Math.max(floor, match[hits[0]] - lead);
    const nextHit = target.findIndex((x, a) => x.k > k && match[a] >= 0);
    const ceiling = nextHit >= 0 ? match[nextHit] - 1 : words.length - 1;
    const last = Math.min(ceiling, match[hits[hits.length - 1]] + tail);
    spans.push({ start: words[first].start, end: words[last].end });
    floor = last + 1;
  });
  return spans;
}

export function cutClip(pcm, rate, start, end, pad = 0.15) {
  const from = Math.max(0, Math.round((start - pad) * rate));
  const to = Math.min(pcm.length, Math.round((end + pad) * rate));
  return pcm.slice(from, Math.max(from, to));
}
