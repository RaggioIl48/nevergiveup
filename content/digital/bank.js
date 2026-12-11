// Turns the rows of the category files into questions of one shape. The tests check every row.
// Row: [number, CEFR level, difficulty 1-3, format, topic, question, answers, why, Spanish, word keys, extras]
//   answers: options with the right one first; true/false for "tf"; word keys for "match".
//   difficulty: how hard the subject is, apart from the English. extras: { text, src, ask }.
import { stableShuffle } from "../course/activities.js";
import { CATEGORIES, LEVELS, categoryById } from "./categories.js";
import { sources } from "./sources.js";
import { wordByKey, wordCard } from "./words.js";
import internet from "./internet.js";
import cybersecurity from "./cybersecurity.js";
import ai from "./ai.js";
import social from "./social.js";
import citizenship from "./citizenship.js";
import media from "./media.js";
import computing from "./computing.js";
import creativity from "./creativity.js";
import movies from "./movies.js";
import music from "./music.js";
import games from "./games.js";
import memes from "./memes.js";
import creators from "./creators.js";
import science from "./science.js";
import history from "./history.js";
import nature from "./nature.js";

export const rows = { internet, cybersecurity, ai, social, citizenship, media, computing, creativity, movies, music, games, memes, creators, science, history, nature };

export const FORMATS = {
  mc: ["Multiple choice", "Choose the correct answer"],
  tf: ["True or false", "True or false?"],
  gap: ["Complete the sentence", "Complete the sentence"],
  match: ["Match the concept", "Match each word with its meaning"],
  prob: ["Identify the problem", "Find the problem"],
  safe: ["Safest action", "Choose the safest action"],
  scen: ["Scenario", "Read the situation and decide"],
  read: ["Reading", "Read and answer"],
  voc: ["Vocabulary in context", "What does it mean here?"],
  crit: ["Critical thinking", "Think it through"],
};

function build(category, [n, cefr, difficulty, format, topic, q, given, why, es, keys, extra = {}]) {
  const id = `dg.${category}.${n}`;
  const [name, simple, deep] = categoryById.get(category).topics[topic];
  const base = {
    id, category, cefr, level: LEVELS.indexOf(cefr) + 1, difficulty, format, topic, topicName: name, prompt: FORMATS[format][1],
    why, es: es || undefined, words: keys.map((k) => wordCard(wordByKey.get(k))), source: extra.src && sources[extra.src], ask: extra.ask || (LEVELS.indexOf(cefr) < 3 ? simple : deep),
  };
  if (format === "match") return { ...base, kind: "match", q, pairs: given.map((k) => [wordByKey.get(k).term, wordByKey.get(k).def]) };
  if (format === "tf") return { ...base, kind: "choice", fixed: true, q, options: ["True", "False"], a: given ? 0 : 1 };
  const options = stableShuffle(given, id);
  const item = { ...base, kind: extra.text ? "read" : "choice", q: format === "gap" ? q.replace("___", "______") : q, options, a: options.indexOf(given[0]) };
  return extra.text ? { ...item, text: extra.text } : item;
}

export const bank = CATEGORIES.flatMap((c) => rows[c.id].map((row) => build(c.id, row)));
export const digitalIndex = new Map(bank.map((q) => [q.id, q]));
