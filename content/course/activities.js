// Turns a card into its activities with fixed rules: the same card always gives the same activities and ids,
// so the server can grade them and a learner's history keeps its meaning.
import { normalize, loose } from "../grade.js";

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

// "sensato (no “sensible”)" would give the answer away among the options.
const bare = (es) => es.replace(/ \(no “[^”]*”\)/, "");
const STATEMENT = /^(I|he|she|we|they|the|my|his|her|their|your)\b/i;
const TIME = /^(.+) (yesterday|today|at night|in the evening|in the end|last year|on Mondays|on the last day|(?:two|2) years ago|at (?:six|6|six o'clock|nine|9))$/;
const PRONOUN = /^(me|you|him|her|it|us|them)$/i;

// The sentence to put in order, with every order that is also right. Only one sentence at a time, because two
// sentences could change places, and only verbs whose object is known, because the particle can move.
function orderOf(card) {
  if (card.order) return card.order;
  const [ctx, text] = card.ex[1];
  const sentence = plain(text);
  const parts = marked(text);
  if (sentence.split(" ").length > 11 || /[.?!] /.test(sentence)) return null;
  if (card.grammar !== "separable") return [ctx, sentence];
  if (parts.length !== 2) return null;
  const object = text.slice(text.indexOf("}") + 1, text.lastIndexOf("{")).trim();
  if (PRONOUN.test(object) || card.fixedObject) return [ctx, sentence];
  return [ctx, sentence, plain(text.replace(/\} .* \{[^}]*\}/, `} ${parts[1]} ${object}`))];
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
    ...choice(`“${plain(third[1])}” Which translation fits ${target} in this sentence?`, bare(card.es), rivals(card, deck, "es").map(bare), `${card.id}s`),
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
  // "asistir a" could also be "go to", so a false friend shows its first letter.
  const cue = card.type === "false-friend" ? `; it starts with “${card.term[0]}”` : "";
  const whole = [second, first].find(([, s]) => marked(s).length === 1);
  if (whole) {
    add("form", "recall", "vocabulary", whole[0], {
      kind: "type", q: `${blank(whole[1])} (${card.type === "pv" ? card.term : bare(card.es)}${cue})`, a: [marked(whole[1])[0], ...(card.formAlso || [])], hints: [`Meaning: ${card.def}.`, `It has ${marked(whole[1])[0].split(" ").length} words.`],
      why: `Complete sentence: “${plain(whole[1])}”`,
    });
  }
  const order = orderOf(card);
  if (order) {
    const words = order[1].split(/\s+/);
    add("order", "recall", "grammar", order[0], {
      kind: "order", q: stableShuffle(words, `${card.id}o`).join(" / "), a: order.slice(1), hints: [`It starts with “${words[0]}”.`], why: card.pattern ? `Pattern: ${card.pattern}.` : `${card.term}: ${card.def}.`,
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
  // Several translations are right, so the task names the one it wants. With collocations, only the noun: the verb is the point.
  // The time can also go first: "Last year his business took off".
  const answers = variants(card.tr[1]);
  const timeFirst = answers.filter((a) => STATEMENT.test(a) && TIME.test(a)).map((a) => a.replace(TIME, (_, before, time) => `${time} ${before}`));
  add("translate", "apply", "writing", "translation", {
    kind: "transform", q: `Say it in English: “${card.tr[0]}” Use “${card.type === "collocation" ? card.term.split(" ").at(-1) : card.term}”.`, a: [...answers, ...timeFirst], hints: [card.pattern ? `Pattern: ${card.pattern}.` : `Meaning: ${card.def}.`], why: `Remember: ${card.trap[2]}`,
  });
  add("produce", "produce", "production", "personal", { kind: "produce", q: card.ask, target: card.term, model: third[1].replace(/[{}]/g, ""), why: "" });
  return out;
}

// "pick my brother and me up" is one verb. "take the bus and get off" is two.
const NOT_NEW_CLAUSE = "(?!(?:but|so|then|because|when) |(?:and|or) (?:get|gets|got|go|goes|went|come|comes|came|put|puts|turn|turns|turned|set|sets|give|gives|gave|look|looks|looked|run|runs|ran|carry|carries|carried|jump|jumped|log|logged|switch|switched) )";
const IRREGULAR = { do: ["did", "done", "does"], get: ["got", "gotten"], make: ["made"], break: ["broke", "broken"], take: ["took", "taken"], realise: ["realize", "realized", "realizes", "realizing"] };

// Did the learner use the target, in any tense, also with words in the middle ("pick my sister up")?
// Words of English Challenge: any of their words may change its ending, and an object may go in the middle.
const DIGITAL_FORMS = { come: ["came"], go: ["went", "gone", "goes"], fall: ["fell", "fallen"], keep: ["kept"], draw: ["drew", "drawn"], stand: ["stood"] };
const endings = (w) => [w, `${w}s`, `${w}es`, `${w}d`, `${w}ed`, `${w}ing`, `${w.replace(/e$/, "")}ing`, `${w}${w.at(-1)}ing`, `${w}${w.at(-1)}ed`, w.replace(/y$/, "ies"), w.replace(/y$/, "ied"), ...(DIGITAL_FORMS[w] || [])];
function usesDigital(said, card) {
  const words = loose(card.term).split(" ").filter((w) => !["a", "an", "the"].includes(w));
  const between = card.type === "word" ? " " : " (?:(?!(?:and|but|then|in|out|up|down|on|off) )[a-z0-9']+ ){0,4}?";
  return new RegExp(` ${words.map((w) => `(?:${endings(w).join("|")})`).join(between)} `).test(said);
}

export function usesTarget(text, card) {
  if (card.digital) return usesDigital(` ${loose(text)} `, card);
  const said = ` ${loose(text)} `;
  const forms = card.ex.flatMap(([, s]) => [marked(s)]);
  const base = card.term.split(" ");
  const verb = base[0];
  const verbs = new Set([verb, card.past, card.pp, ...forms.map((f) => f[0].split(" ").find((w) => w.slice(0, 2).toLowerCase() === verb.slice(0, 2)))].filter(Boolean).map((w) => w.toLowerCase()));
  for (const w of [...verbs]) {
    verbs.add(/(s|sh|ch|x|z|o)$/.test(w) ? `${w}es` : `${w}s`).add(`${w}ing`).add(`${w}ed`).add(`${w}d`);
    verbs.add(`${w.replace(/e$/, "")}ing`).add(`${w}${w.at(-1)}ing`).add(w.replace(/y$/, "ied")).add(w.replace(/y$/, "ies"));
  }
  for (const w of IRREGULAR[verb] || []) verbs.add(w);
  const tail = base.slice(1).map((w) => loose(w)).filter(Boolean);
  if (card.type === "false-friend") return new RegExp(` (${[...verbs].join("|")}) `).test(said);
  if (card.type === "pv") return new RegExp(` (${[...verbs].join("|")}) (?:${NOT_NEW_CLAUSE}[a-z0-9']+ ){0,5}?${tail.join(" ")} `).test(said);
  // Collocations and idioms: the verb in any form and the other key words close behind it.
  const key = tail.filter((w) => !["a", "an", "the", "to", "you", "your", "someone", "up", "of", "on", "in"].includes(w));
  if (card.type === "collocation" || /^(break|hit|get|cost)$/.test(verb)) {
    const any = `(?:${[...verbs].join("|")})`;
    const rest = key.map((w) => `${w}s?`).join(" ([a-z0-9']+ ){0,3}?");
    // Also the other way round: "the best decision I have ever made".
    return new RegExp(` ${any} ([a-z0-9']+ ){0,5}?${rest} | ${rest} (?:${NOT_NEW_CLAUSE}[a-z0-9']+ ){0,5}?${any} `).test(said);
  }
  return said.includes(` ${loose(card.term)} `) || said.includes(` ${loose(card.term).replace("it's ", "")} `);
}
