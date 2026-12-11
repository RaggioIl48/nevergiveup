// Turns a card into its activities with fixed rules: the same card always gives the same activities and ids,
// so the server can grade them and a learner's history keeps its meaning.
import { normalize } from "../grade.js";

const hash = (s) => [...s].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// A stable shuffle: depends only on the seed.
export const stableShuffle = (list, seed) => list.map((x, i) => [hash(`${seed}:${i}`), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

// "[a|b] c" -> ["a c", "b c"]; "[a|]" makes a word optional.
// A "|" outside brackets separates whole sentences.
export function variants(pattern) {
  const whole = pattern.replace(/\[[^\]]*\]/g, (m) => m.replaceAll("|", "\0")).split("|");
  if (whole.length > 1) return whole.flatMap((p) => variants(p.replaceAll("\0", "|")));
  const m = pattern.match(/\[([^\]]*)\]/);
  if (!m) return [pattern.replace(/\s+/g, " ").replace(/\s+([.,?!])/g, "$1").trim()];
  return m[1].split("|").flatMap((option) => variants(pattern.slice(0, m.index) + option + pattern.slice(m.index + m[0].length)));
}

export const plain = (s) => s.replace(/[{}]/g, "");
const marked = (s) => [...s.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
const blank = (s) => s.replace(/\{[^}]*\}/g, "_____");

const choice = (q, right, wrong, seed) => {
  const options = stableShuffle([right, ...wrong], seed);
  return { kind: "choice", q, options, a: options.indexOf(right) };
};

// Flattens verbs and their senses into one list of cards.
export function cardsOf(entries) {
  return entries.flatMap((e) => (e.senses
    ? e.senses.map((s) => ({ ...s, id: `pv.${e.id}.${s.id}`, entry: e.id, type: "pv", term: e.term, past: e.past, pp: e.pp, siblings: e.senses.length }))
    : [{ ...e, id: `${e.type === "collocation" ? "co" : e.type === "idiom" ? "id" : e.type === "expression" ? "ex" : "ff"}.${e.id}`, entry: e.id, siblings: 1 }]));
}

// Wrong definitions and translations come first from the other meanings of the same verb, which is the
// distinction worth learning, then from other cards of the same kind.
function rivals(card, deck, field) {
  const family = deck.filter((c) => c.entry === card.entry && c.id !== card.id);
  const rest = stableShuffle(deck.filter((c) => c.entry !== card.entry && (c.type === "pv") === (card.type === "pv")), card.id);
  return [...new Set([...family, ...rest].map((c) => c[field]))].filter((x) => x !== card[field]).slice(0, 3);
}

export function activitiesFor(card, deck) {
  const out = [];
  const isPv = card.type === "pv";
  const target = `“${card.term}”`;
  const add = (key, rung, skill, ctx, activity) => out.push({ id: `${card.id}#${key}`, concept: card.id, rung, skill, ctx, ...activity });
  const [first, second, third] = card.ex;
  const hintWords = `${card.es}${card.pattern ? ` · ${card.pattern}` : ""}`;

  add("meaning", "recognise", "vocabulary", first[0], {
    ...choice(`“${plain(first[1])}” What does ${target} mean here?`, card.def, rivals(card, deck, "def"), `${card.id}m`),
    why: `${card.term}: ${card.def} (${card.es}).`,
  });
  add("spanish", "recognise", "vocabulary", third[0], {
    ...choice(`“${plain(third[1])}” Which translation fits ${target} in this sentence?`, card.es, rivals(card, deck, "es"), `${card.id}s`),
    why: `Here ${target} means “${card.def}”.`,
  });
  const family = deck.filter((c) => c.entry === card.entry && c.id !== card.id);
  if (family.length) {
    add("which", "understand", "vocabulary", second[0], {
      ...choice(`In which sentence does ${target} mean “${card.def}”?`, plain(second[1]), family.slice(0, 3).map((c) => plain(c.ex[0][1])), `${card.id}w`),
      why: `Look at who or what does the action. Pattern: ${card.pattern}.`,
    });
  }
  const gap = card.gapEx ? [card.gapEx, card.gapAnswer] : [blank(first[1]), marked(first[1]).join(" … ")];
  add("gap", "understand", "vocabulary", first[0], {
    ...choice(gap[0].replace(/_{3,}/g, "_____"), gap[1], card.not, `${card.id}g`), hints: [`Meaning: ${card.def}.`],
    why: `${card.term}: ${card.def}.`,
  });
  add("natural", "understand", isPv ? "grammar" : "vocabulary", "accuracy", {
    ...choice("Which sentence would a fluent speaker say?", card.trap[1], [card.trap[0]], `${card.id}t`), hints: [card.trap[2]], why: card.trap[2],
  });
  if (card.dlg) {
    const [ctx, lines, q, options, a] = card.dlg;
    add("dialogue", "understand", "listening", ctx, {
      kind: "dialogue", script: lines.map(([who, text]) => ({ who, text })), q, options, a,
      why: `Key line: “${lines.at(-1)[1]}” ${card.term}: ${card.def}.`,
    });
  }

  if (isPv) {
    // Only the particle is missing; with a three-part verb, both small words are.
    const parts = marked(third[1]);
    const particle = card.term.split(" ").slice(1).join(" ");
    const q = third[1].replace(/\{([^}]*)\}(?!.*\{)/, (_, chunk) => (chunk === particle ? "_____" : chunk.replace(new RegExp(`\\s${particle}$`), " _____"))).replace(/[{}]/g, "");
    if (parts.length && q.includes("_____")) {
      add("particle", "recall", "vocabulary", third[0], { kind: "type", q: `${q} (${card.es})`, a: [particle], hints: [`The verb is “${card.term.split(" ")[0]} _____”.`], why: `${card.term}: ${card.def}.` });
    }
  } else if (card.key) {
    add("word", "recall", "vocabulary", "recall", { kind: "type", q: card.key[0], a: variants(card.key[1]), hints: [`It means “${card.def}”.`], why: card.rule || `${card.term}: ${card.def}.` });
  }
  // The whole expression, in the right form.
  const whole = [second, first].find(([, s]) => marked(s).length === 1);
  if (whole) {
    add("form", "recall", "vocabulary", whole[0], {
      kind: "type", q: `${blank(whole[1])} (${card.type === "pv" ? card.term : card.es})`, a: [marked(whole[1])[0]], hints: [`Meaning: ${card.def}.`, `It has ${marked(whole[1])[0].split(" ").length} words.`],
      why: `Complete sentence: “${plain(whole[1])}”`,
    });
  }
  const words = plain(second[1]).split(/\s+/);
  if (words.length <= 11 && (card.grammar !== "separable" || marked(second[1]).length === 2)) {
    add("order", "recall", "grammar", second[0], {
      kind: "order", q: stableShuffle(words, `${card.id}o`).join(" / "), a: [plain(second[1])], hints: [`It starts with “${words[0]}”.`], why: card.pattern ? `Pattern: ${card.pattern}.` : `${card.term}: ${card.def}.`,
    });
  }
  add("dictation", "recall", "listening", third[0], { kind: "dictation", say: plain(third[1]), a: [plain(third[1])], why: `${card.term}: ${card.def}.` });
  add("say", "recognise", "speaking", first[0], { kind: "shadow", say: plain(first[1]), why: "Say the whole sentence clearly." });

  if (card.tense) add("tense", "apply", "grammar", "tenses", { kind: "transform", q: card.tense[0], a: variants(card.tense[1]), hints: [card.past ? `${card.term.split(" ")[0]} – ${card.past} – ${card.pp}` : "Change only the verb."], why: `${card.term}: ${card.def}.` });
  if (card.formal) {
    add("formal", "apply", "writing", "register", {
      kind: "transform", q: isPv ? `Say it with ${target}: “${card.formal[0]}”` : `Rewrite: “${card.formal[0]}” ${card.formal[2] || `Use ${target}.`}`, a: variants(card.formal[1]),
      hints: [hintWords], why: isPv ? `${card.term} is more natural in conversation.` : card.rule,
    });
  }
  add("translate", "apply", "writing", "translation", { kind: "transform", q: `Say it in English: “${card.tr[0]}”`, a: variants(card.tr[1]), hints: [isPv ? `Use ${target}.` : `It contains: ${target}.`], why: `Remember: ${card.trap[2]}` });
  add("produce", "produce", "production", "personal", { kind: "produce", q: card.ask, target: card.term, model: third[1].replace(/[{}]/g, ""), why: "" });
  return out;
}

const IRREGULAR = { do: ["did", "done", "does"], get: ["got", "gotten"], make: ["made"], break: ["broke", "broken"], take: ["took", "taken"], realise: ["realize", "realized", "realizes", "realizing"] };

// Did the learner use the target, in any tense, also with words in the middle ("pick my sister up")?
export function usesTarget(text, card) {
  const said = ` ${normalize(text)} `;
  const forms = card.ex.flatMap(([, s]) => [marked(s)]);
  const base = card.term.split(" ");
  const verb = base[0];
  const verbs = new Set([verb, card.past, card.pp, ...forms.map((f) => f[0].split(" ").find((w) => w.slice(0, 2).toLowerCase() === verb.slice(0, 2)))].filter(Boolean).map((w) => w.toLowerCase()));
  for (const w of [...verbs]) {
    verbs.add(/(s|sh|ch|x|z|o)$/.test(w) ? `${w}es` : `${w}s`).add(`${w}ing`).add(`${w}ed`).add(`${w}d`);
    verbs.add(`${w.replace(/e$/, "")}ing`).add(`${w}${w.at(-1)}ing`).add(w.replace(/y$/, "ied")).add(w.replace(/y$/, "ies"));
  }
  for (const w of IRREGULAR[verb] || []) verbs.add(w);
  const tail = base.slice(1).map((w) => normalize(w)).filter(Boolean);
  if (card.type === "false-friend") return new RegExp(` (${[...verbs].join("|")}) `).test(said);
  if (card.type === "pv") return new RegExp(` (${[...verbs].join("|")}) ([a-z']+ ){0,4}?${tail.join(" ")} `).test(said);
  // Collocations and idioms: the verb in any form and the other key words close behind it.
  const key = tail.filter((w) => !["a", "an", "the", "to", "you", "your", "someone", "up", "of", "on", "in"].includes(w));
  if (card.type === "collocation" || /^(break|hit|get|cost)$/.test(verb)) return new RegExp(` (${[...verbs].join("|")}) ([a-z']+ ){0,5}?${key.map((w) => `${w}s?`).join(" ([a-z']+ ){0,3}?")} `).test(said);
  return said.includes(` ${normalize(card.term)} `) || said.includes(` ${normalize(card.term).replace("it's ", "")} `);
}
