// Level test: which tasks a learner gets, how they are marked and what score they give. Pure functions, used by the server.
// Reading and Listening have two stages: everybody starts in the middle, and the first stage decides how hard the second is.
import { completeWords, dailyLife, passages } from "./reading.js";
import { replies, sets } from "./listening.js";
import { sentences, emails, discussions, repeats, interviews } from "./production.js";
import { similarity } from "../grade.js";
import { toHalf, cefrOf } from "./scale.js";

// In order. `minutes` is the time for the whole part; the parts with audio and speech set their own pace.
export const MODULES = [
  { id: "reading1", section: "reading", title: "Reading, part 1", minutes: 11 },
  { id: "reading2", section: "reading", title: "Reading, part 2", minutes: 13 },
  { id: "listening1", section: "listening", title: "Listening, part 1" },
  { id: "listening2", section: "listening", title: "Listening, part 2" },
  { id: "writing1", section: "writing", title: "Writing: build the sentences", minutes: 6 },
  { id: "writing2", section: "writing", title: "Writing: an email", minutes: 8 },
  { id: "writing3", section: "writing", title: "Writing: a class discussion", minutes: 10 },
  { id: "speaking1", section: "speaking", title: "Speaking: listen and repeat" },
  { id: "speaking2", section: "speaking", title: "Speaking: an interview" },
];
export const moduleById = new Map(MODULES.map((m) => [m.id, m]));

const seedOf = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
// Authors write the right option first. Its place depends only on the id, so it is the same on every request.
const place = (id, options) => {
  const a = seedOf(id) % options.length;
  const rest = options.slice(1);
  return { options: [...rest.slice(0, a), options[0], ...rest.slice(a)], a };
};
const GAP = /\[([^\]]+)\]/g;
const withKeys = (task) => {
  if (task.type === "reply") return { ...task, ...place(task.id, task.options) };
  if (task.questions) return { ...task, questions: task.questions.map(([q, options], i) => ({ q, ...place(`${task.id}.${i}`, options) })) };
  if (task.type === "words") return { ...task, missing: [...task.text.matchAll(GAP)].map((m) => m[1]) };
  return task;
};
export const tasks = [...completeWords, ...dailyLife, ...passages, ...replies, ...sets, ...sentences, ...emails, ...discussions, ...repeats, ...interviews].map(withKeys);
export const taskById = new Map(tasks.map((t) => [t.id, t]));

// What the browser receives: no answers. The pieces of a sentence go in alphabetical order.
export function publicTask(id) {
  const { a, also, missing, questions, pieces, ...task } = taskById.get(id);
  if (missing) task.text = task.text.replace(GAP, (_, letters) => `[${letters.length}]`);
  if (questions) task.questions = questions.map(({ q, options }) => ({ q, options }));
  if (pieces) task.pieces = pieces.toSorted((x, y) => x.localeCompare(y));
  return task;
}

const from = (list, level) => list.filter((t) => t.level === level);
const named = (name) => sets.filter((t) => t.name === name);
const conversations = named("Conversation"), announcements = named("Announcement"), talks = named("Academic talk");
// [how many, from where], for the first stage and for each road of the second.
const READING = {
  first: [[1, completeWords, "B1"], [1, dailyLife, "A2"], [1, dailyLife, "B1"], [1, passages, "B2"]],
  low: [[1, completeWords, "A2"], [2, dailyLife, "A1"], [1, dailyLife, "A2"], [1, passages, "B1"]],
  mid: [[1, completeWords, "B2"], [1, dailyLife, "B2"], [1, passages, "B1"], [1, passages, "C1"]],
  high: [[1, completeWords, "C1"], [1, dailyLife, "B2"], [1, passages, "C1"], [1, passages, "C2"]],
};
const LISTENING = {
  first: [[2, replies, "A2"], [2, replies, "B1"], [2, replies, "B2"], [1, conversations, "B1"], [1, announcements, "B1"]],
  low: [[4, replies, "A1"], [3, replies, "A2"], [1, announcements, "A2"], [1, conversations, "A2"]],
  mid: [[2, replies, "B1"], [3, replies, "B2"], [2, replies, "C1"], [1, conversations, "B2"], [1, talks, "B2"]],
  high: [[4, replies, "C1"], [3, replies, "C2"], [1, conversations, "C1"], [1, talks, "C1"], [1, talks, "C2"]],
};
const SENTENCES = [[1, sentences, "A1"], [2, sentences, "A2"], [2, sentences, "B1"], [2, sentences, "B2"], [2, sentences, "C1"]];
export const roadFor = (ability) => (ability < 2.7 ? "low" : ability < 4.3 ? "mid" : "high");

// Tasks this learner has not seen come first, so a second test is a different one while the bank lasts.
function draw(plan, { used, seen, random }) {
  const taken = new Set(used);
  return plan.flatMap(([n, list, level]) => {
    const order = from(list, level).filter((t) => !taken.has(t.id)).map((t) => [seen.has(t.id) ? 1 : 0, random(), t.id]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const ids = order.slice(0, n).map((x) => x[2]);
    ids.forEach((id) => taken.add(id));
    return ids;
  });
}
const oneOf = (groups, { seen, random }) => groups.map((ids) => [ids.some((id) => seen.has(id)) ? 1 : 0, random(), ids]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][2];
const grouped = (list) => Object.values(Object.groupBy(list, (t) => t.set)).map((g) => g.map((t) => t.id));

// state: { modules: { id: [task ids] }, answers: { task id: answer } }
export function drawModule(id, state, { seen = new Set(), random = Math.random } = {}) {
  const used = Object.values(state.modules || {}).flat();
  const opts = { used, seen, random };
  const road = (first) => roadFor(abilityOf(marks(state.modules[first], state.answers)).mean);
  if (id === "reading1") return draw(READING.first, opts);
  if (id === "reading2") return draw(READING[road("reading1")], opts);
  if (id === "listening1") return draw(LISTENING.first, opts);
  if (id === "listening2") return draw(LISTENING[road("listening1")], opts);
  if (id === "writing1") return draw(SENTENCES, opts);
  if (id === "writing2") return oneOf(emails.map((t) => [t.id]), opts);
  if (id === "writing3") return oneOf(discussions.map((t) => [t.id]), opts);
  if (id === "speaking1") return oneOf(grouped(repeats), opts);
  return oneOf(grouped(interviews), opts);
}

const plain = (text) => String(text).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
// Keeps only answers with the shape a task expects. Anything else counts as no answer.
export function cleanAnswer(task, value) {
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  if (task.type === "reply") return Number.isInteger(value) ? value : null;
  if (task.questions) return task.questions.map((_, i) => (Number.isInteger(value?.[i]) ? value[i] : null));
  if (task.type === "words") return task.missing.map((_, i) => text(value?.[i], 12));
  if (task.type === "build") return Array.isArray(value) ? value.slice(0, 12).map((v) => text(v, 20)) : [];
  if (task.type === "interview") return { text: text(value?.text, 2000), seconds: Math.max(0, Math.min(120, Math.round(Number.isFinite(value?.seconds) ? value.seconds : 0))) };
  return text(value, task.type === "repeat" ? 300 : 5000);
}

// Each mark: the level of the question, the share that was right (0 to 1), the chance of guessing it and its weight.
// The gaps of one text depend on each other, so they weigh less than separate questions.
export function marks(ids, answers) {
  return ids.flatMap((id) => {
    const task = taskById.get(id);
    const given = answers[id];
    const base = { id, level: task.level };
    if (task.type === "reply") return [{ ...base, ok: given === task.a ? 1 : 0, guess: 0.25, weight: 1 }];
    if (task.questions) return task.questions.map((q, i) => ({ ...base, ok: given?.[i] === q.a ? 1 : 0, guess: 0.25, weight: 0.9 }));
    if (task.type === "words") return task.missing.map((letters, i) => ({ ...base, ok: plain(given?.[i] || "") === letters ? 1 : 0, guess: 0.03, weight: 0.5 }));
    if (task.type === "build") {
      const said = plain((given || []).join(" "));
      return [{ ...base, ok: [task.pieces.join(" "), ...task.also].some((s) => plain(s) === said) ? 1 : 0, guess: 0.03, weight: 1 }];
    }
    if (task.type === "repeat") {
      // A recogniser mishears a word now and then, so nine words out of ten is a complete sentence.
      const share = similarity(task.script[0].text, given || "");
      return [{ ...base, ok: share >= 0.88 ? 1 : share < 0.5 ? 0 : (share - 0.5) / 0.5, guess: 0.02, weight: 1 }];
    }
    return [];
  });
}

// Item response model on the 1-6 scale. A learner in the middle of a level answers about three of every four questions of
// that level. The difficulties come from the authors' levels, not from data of real test takers.
const MIDDLE = { A1: 1.25, A2: 2.25, B1: 3.25, B2: 4.25, C1: 5.25, C2: 5.9 };
const SLOPE = 2;
const EASIER = 0.4;
const GRID = Array.from({ length: 116 }, (_, i) => 0.6 + i * 0.05);
export function chance(ability, { level, guess }) {
  return guess + (1 - guess) / (1 + Math.exp(-SLOPE * (ability - (MIDDLE[level] - EASIER))));
}
export function abilityOf(list) {
  const logs = GRID.map((x) => list.reduce((sum, m) => {
    const p = Math.min(0.995, Math.max(0.005, chance(x, m)));
    return sum + m.weight * (m.ok * Math.log(p) + (1 - m.ok) * Math.log(1 - p));
  }, -((x - 3.5) ** 2) / (2 * 2.2 ** 2)));
  const top = Math.max(...logs);
  const dens = logs.map((l) => Math.exp(l - top));
  const total = dens.reduce((a, b) => a + b, 0);
  const mean = dens.reduce((s, d, i) => s + d * GRID[i], 0) / total;
  const sd = Math.sqrt(dens.reduce((s, d, i) => s + d * (GRID[i] - mean) ** 2, 0) / total);
  return { mean, sd };
}

// Levels the coach gives to a text or an answer, on the same scale.
const COACH = { A1: 1.25, A2: 2.25, B1: 3.25, "B1+": 3.6, B2: 4.25, "B2+": 4.75, C1: 5.25, C2: 6 };
const UNREAD_MAX = 4.5;
// How much of the test has an answer, right or wrong.
export function answeredShare(state) {
  const filled = Object.values(state.modules).flat().flatMap((id) => {
    const a = state.answers[id];
    return Array.isArray(a) && taskById.get(id).type !== "build" ? a.map((x) => x !== null && x !== "") : [Array.isArray(a) ? a.length > 0 : a !== null && a !== undefined && a !== "" && a.text !== ""];
  });
  return filled.filter(Boolean).length / Math.max(1, filled.length);
}
const sectionScore = (score, sd) => ({ score: toHalf(score), cefr: cefrOf(toHalf(score)), low: toHalf(score - sd), high: toHalf(score + sd) });

// reviews: { writing2, writing3, speaking2 } with { level } from the coach. A part without its review is listed in `missing`
// and the section is worked out from the rest, so it never looks more certain than it is.
export function scoreTest(state, reviews = {}) {
  const has = (id) => Array.isArray(state.modules[id]);
  const sections = {};
  for (const [name, ids] of [["reading", ["reading1", "reading2"]], ["listening", ["listening1", "listening2"]]]) {
    if (!ids.every(has)) { sections[name] = null; continue; }
    const list = marks(ids.flatMap((id) => state.modules[id]), state.answers);
    const { mean, sd } = abilityOf(list);
    sections[name] = { ...sectionScore(mean, sd), right: list.filter((m) => m.ok === 1).length, total: list.length };
  }
  for (const [name, first, rest] of [["writing", "writing1", { writing2: 0.35, writing3: 0.4 }], ["speaking", "speaking1", { speaking2: 0.7 }]]) {
    if (!has(first)) { sections[name] = null; continue; }
    const list = marks(state.modules[first], state.answers);
    const base = abilityOf(list);
    const missing = Object.keys(rest).filter((id) => !COACH[reviews[id]?.level]);
    let score = base.mean, weight = 1;
    const given = Object.entries(rest).filter(([id]) => !missing.includes(id));
    if (given.length) {
      const own = 1 - Object.values(rest).reduce((a, b) => a + b, 0);
      weight = own + given.reduce((n, [, w]) => n + w, 0);
      score = (base.mean * own + given.reduce((n, [id, w]) => n + COACH[reviews[id].level] * w, 0)) / weight;
    }
    // Building or repeating sentences alone does not show more than B2: that needs the texts or the interview.
    else score = Math.min(score, UNREAD_MAX);
    sections[name] = { ...sectionScore(score, given.length ? 0.5 : Math.max(0.5, base.sd)), right: list.filter((m) => m.ok === 1).length, total: list.length, ...(missing.length ? { missing } : {}) };
  }
  const done = Object.values(sections).filter(Boolean);
  const mean = done.reduce((n, s) => n + s.score, 0) / done.length;
  const score = toHalf(mean);
  return { score, cefr: cefrOf(score), sections, provisional: done.length < 4 || done.some((s) => s.missing) };
}
