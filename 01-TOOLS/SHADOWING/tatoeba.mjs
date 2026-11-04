// Tatoeba: sentence text is CC BY 2.0 FR; each recording carries its speaker's own licence, and only
// free licences that allow redistribution are accepted.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "downloads");
export const FREE = ["CC BY 4.0", "CC0 1.0"];
let cache = null;

// Needs downloads/sentences_with_audio.csv and downloads/eng.tsv (see README).
export function loadTatoeba() {
  if (cache) return cache;
  const text = new Map();
  for (const line of readFileSync(join(DIR, "eng.tsv"), "utf8").split("\n")) {
    const [id, lang, s] = line.split("\t");
    if (lang === "eng" && s) text.set(Number(id), s.trim());
  }
  const audio = new Map();
  for (const line of readFileSync(join(DIR, "sentences_with_audio.csv"), "utf8").split("\n")) {
    const [id, audioId, speaker, licence] = line.split("\t");
    const n = Number(id);
    if (text.has(n) && !audio.has(n)) audio.set(n, { audioId, speaker, licence: (licence || "").trim() });
  }
  cache = { text, audio };
  return cache;
}

export function tatoebaSentences(ids) {
  const { text, audio } = loadTatoeba();
  return ids.map((id) => {
    const a = audio.get(id);
    if (!a || !text.has(id)) throw new Error(`Tatoeba sentence ${id} has no English recording`);
    if (!FREE.includes(a.licence)) throw new Error(`Tatoeba sentence ${id}: licence "${a.licence}" not allowed`);
    return { id, text: text.get(id), speaker: a.speaker, licence: a.licence, mp3Url: `https://tatoeba.org/audio/download/${a.audioId}` };
  });
}
