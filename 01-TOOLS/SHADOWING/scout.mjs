// Lists candidate VOA stories with their difficulty so sources.json can be chosen by hand.
import { listStories, fetchVoa } from "./voa.mjs";
import { splitSentences } from "./align.mjs";
const zones = process.argv.slice(2);
const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/e$/, "").match(/[aeiouy]+/g) || []).length);
for (const zp of zones) {
  const [zone, page] = zp.split(":");
  for (const url of (await listStories(page ? `${zone}?p=${page}` : zone)).slice(0, 20)) {
    try {
      const s = await fetchVoa(url);
      if (!s.mp3Url || s.wireCredit) { console.log(`SKIP ${s.wireCredit ? "wire" : "no-mp3"} ${url}`); continue; }
      const text = s.paragraphs.slice(0, 3).join(" ");
      const sentences = splitSentences(text);
      const words = text.split(/\s+/);
      const fk = 0.39 * (words.length / sentences.length) + 11.8 * (words.reduce((n, w) => n + syllables(w), 0) / words.length) - 15.59;
      console.log(`${fk.toFixed(1)}\t${sentences.length}s/${words.length}w\t${zone}\t${url}\t${s.title}`);
    } catch (e) { console.log(`ERR ${url} ${e.message}`); }
  }
}
