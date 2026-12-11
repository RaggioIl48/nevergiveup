// The course: units, lessons, concepts and every activity, assembled once. The server owns this module and sends
// each lesson on demand, so the browser never downloads the whole curriculum.
import { phrasals } from "./phrasals.js";
import { vocab } from "./vocab.js";
import { classes, grammarConcepts } from "./classes.js";
import { cardsOf, activitiesFor } from "./activities.js";
import { digitalCards, digitalConcepts, digitalItems } from "../digital/words.js";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const STAGES = ["learn", "understand", "guided", "context", "recall", "produce"];

export const cards = cardsOf([...phrasals, ...vocab]);
const cardIndex = new Map(cards.map((c) => [c.id, c]));
const byCard = new Map(cards.map((c) => [c.id, activitiesFor(c, cards)]));
const notes = new Map(phrasals.map((p) => [p.id, { note: p.note, compare: p.compare }]));

const pv = (...ids) => ids.map((id) => `pv.${id}`);
const co = (...ids) => ids.map((id) => `co.${id}`);
const idm = (...ids) => ids.map((id) => `id.${id}`);
const ff = (...ids) => ids.map((id) => `ff.${id}`);

// Lesson: [title, goal, concept ids]. A string names a class written by hand.
const plan = [
  { id: "a1-first", level: "A1", title: "First conversations", goal: "Introduce yourself, your family and your day.", lessons: ["a1-first-1", "a1-first-2", "a1-first-3", "a1-first-4", "a1-first-5", "a1-first-6"] },
  { id: "a2-phrasals", level: "A2", title: "Everyday phrasal verbs", goal: "Use the phrasal verbs you need at home and when you travel.", lessons: [
    ["On the move", "I can talk about planes, buses and lifts home.", pv("take-off.leave-ground", "get-on.board", "pick-up.collect")],
    ["Around the house", "I can ask people to do things at home.", pv("take-off.remove", "pick-up.lift", "turn-off.switch-off")],
    ["Louder, quieter, safer", "I can control the things around me and say who takes care of others.", pv("turn-up.volume", "turn-down.volume", "look-after.care")],
  ] },
  { id: "a2-make-do", level: "A2", title: "Make or do?", goal: "Choose the right verb without translating “hacer”.", lessons: [
    ["Decisions, mistakes and chores", "I can use make for results and do for tasks.", co("make-a-decision", "make-a-mistake", "do-homework", "do-the-shopping")],
  ] },
  { id: "b1-phrasals", level: "B1", title: "Phrasal verbs for real life", goal: "Talk about plans, problems and people as English speakers do.", lessons: [
    ["Start, stop, keep trying", "I can talk about habits, hobbies and determination.", pv("give-up.stop-trying", "give-up.habit", "take-up.hobby")],
    ["Later, please", "I can talk about plans, delays and discoveries.", pv("put-off.postpone", "look-forward-to.anticipate", "find-out.discover")],
    ["People and invitations", "I can describe relationships and say no to an offer.", pv("get-on.relate", "turn-up.arrive", "turn-down.refuse")],
    ["Solving problems", "I can explain what I need and how I find an answer.", pv("run-out-of.finish", "work-out.solve", "look-up.search")],
    ["Body and energy", "I can talk about exercise, illness and carrying on.", pv("work-out.exercise", "get-over.recover", "carry-on.continue")],
    ["Work and breakdowns", "I can talk about starting things and things that fail.", pv("set-up.start", "break-down.machine", "take-off.time-off")],
    ["Growing up and learning", "I can talk about my childhood and what I learned naturally.", pv("bring-up.raise", "pick-up.learn")],
  ] },
  { id: "b1-make-do", level: "B1", title: "Make, do and money", goal: "Use common combinations that Spanish says in another way.", lessons: [
    ["Progress, effort and money", "I can talk about getting better and earning a living.", co("make-progress", "make-an-effort", "make-money")],
    ["Favours and good sense", "I can ask for help and judge an idea.", co("do-someone-a-favour", "make-sense")],
  ] },
  { id: "b1-false-friends", level: "B1", title: "False friends", goal: "Avoid words that look Spanish and mean something else.", lessons: [
    ["Not what it looks like", "I can use actually, eventually and realise correctly.", ff("actually", "eventually", "realise")],
    ["Feelings and good judgement", "I can use attend, sensible and embarrassed correctly.", ff("attend", "sensible", "embarrassed")],
  ] },
  { id: "b1-idioms", level: "B1", title: "Say it like a friend", goal: "Use expressions you will hear in any conversation.", lessons: [
    ["Easy, ill, your choice", "I can understand and use three very common expressions.", [...idm("a-piece-of-cake", "under-the-weather"), "ex.its-up-to-you"]],
    ["Small phrases, big help", "I can add information, show doubt and say that an effort is justified.", ["ex.by-the-way", "ex.as-far-as-i-know", "ex.its-worth-it"]],
  ] },
  { id: "b2-phrasals", level: "B2", title: "Phrasal verbs with attitude", goal: "Express success, disappointment and conflict.", lessons: [
    ["Ideas that work", "I can describe how ideas are born, grow and end.", pv("come-up-with.invent", "take-off.succeed", "work-out.end-well")],
    ["Disappointment", "I can talk about losing trust, interest or control.", pv("let-down.disappoint", "put-off.dislike", "break-down.cry")],
    ["Truth, lies and peace", "I can talk about difficult topics and making peace.", pv("bring-up.mention", "make-up.invent", "make-up.reconcile")],
  ] },
  { id: "b2-idioms", level: "B2", title: "Idioms with a picture", goal: "Understand the image and use the idiom at the right moment.", lessons: [
    ["Meeting people", "I can start a conversation and react to what I hear.", [...idm("break-the-ice", "hit-the-nail-on-the-head"), "ex.no-wonder"]],
    ["Fear, price and frequency", "I can exaggerate in a natural way.", idm("get-cold-feet", "cost-an-arm-and-a-leg", "once-in-a-blue-moon")],
  ] },
  { id: "c1-nuance", level: "C1", title: "Nuance and stance", goal: "Control how strongly you say things and where the focus falls.", lessons: ["c1-nuance-1", "c1-nuance-2"] },
  { id: "c2-irony", level: "C2", title: "Irony and understatement", goal: "Catch and create meanings that the words do not say.", lessons: ["c2-irony-1", "c2-irony-2"] },
];

const of = (id, key) => byCard.get(id).find((a) => a.id === `${id}#${key}`);
const firstOf = (id, ...keys) => keys.map((k) => of(id, k)).find(Boolean);

function cardPanel(card) {
  return {
    type: "card", id: card.id, term: card.term, kind: card.type, level: card.level, def: card.def, es: card.es, pattern: card.pattern, grammar: card.grammar,
    forms: card.past ? `${card.term.split(" ")[0]} – ${card.past} – ${card.pp}` : undefined, rule: card.rule, rel: card.rel,
    examples: card.ex.map(([ctx, text]) => ({ ctx, text })), trap: { wrong: card.trap[0], right: card.trap[1], why: card.trap[2] }, compare: notes.get(card.entry)?.compare, entry: card.entry,
  };
}

// Understand -> guided -> context -> recall (with concepts from the previous lesson) -> produce.
function cardLesson(ids, previous, n) {
  const recall = [["form", "order", "dictation"], ["translate", "word"], ["tense", "particle", "translate"], ["order", "dictation"]];
  const stages = {
    understand: ids.map((id) => firstOf(id, "which", "meaning")),
    guided: [...ids.map((id) => of(id, "gap")), ...ids.slice(0, ids.length > 3 ? 1 : 2).map((id) => of(id, "natural"))],
    context: [...ids.map((id, i) => firstOf(id, "dialogue", i % 2 ? "spanish" : "word", "spanish")), of(ids[n % ids.length], "say")],
    recall: [...ids.map((id, i) => firstOf(id, ...recall[i])), ...(ids.length > 3 ? [] : [firstOf(ids[0], "translate")]), firstOf(ids.at(-1), "formal", "tense", "dictation"),
      ...previous.slice(0, 2).map((id, i) => firstOf(id, ...(i ? ["dictation", "order"] : ["tense", "translate"])))],
    produce: [of(ids[n % ids.length], "produce")],
  };
  for (const key of Object.keys(stages)) stages[key] = [...new Set(stages[key])];
  return { learn: ids.map((id) => cardPanel(cardIndex.get(id))), stages };
}

function classLesson(id) {
  const c = classes[id];
  let n = 0;
  // Ids count items inside the lesson. Progress is kept per concept, so adding items later is safe.
  const own = ({ c: concept, ...item }) => ({ id: `${id}-${(n += 1)}`, concept, ...item });
  const stages = { understand: [c.notice].map(own), guided: c.guided.map(own), context: c.context.map(own), recall: c.recall.map(own), produce: [c.produce].map(own) };
  return {
    title: c.title, goal: c.goal, stages,
    learn: c.learn.map(([title, text, es, examples, watch]) => ({ type: "concept", title, text, es, examples: examples.map(([en, t]) => ({ text: en, es: t })), watch })),
  };
}

export const lessons = new Map();
export const units = plan.map((unit) => {
  let previous = [];
  const list = unit.lessons.map((entry, n) => {
    const id = typeof entry === "string" ? entry : `${unit.id}-${n + 1}`;
    const lesson = typeof entry === "string" ? classLesson(entry) : { title: entry[0], goal: entry[1], ...cardLesson(entry[2], previous, n) };
    const items = STAGES.slice(1).flatMap((s) => lesson.stages[s]);
    const concepts = typeof entry === "string" ? [...new Set(items.map((i) => i.concept))] : entry[2];
    if (typeof entry !== "string") previous = entry[2];
    lessons.set(id, { id, unitId: unit.id, level: unit.level, concepts, ...lesson });
    return { id, title: lesson.title, goal: lesson.goal, activities: items.length, minutes: Math.round(lesson.learn.length * 0.7 + items.length * 0.6) };
  });
  return { ...unit, lessons: list };
});

export const concepts = new Map([
  ...cards.map((c) => [c.id, { id: c.id, type: c.type, term: c.term, def: c.def, es: c.es, level: c.level, entry: c.entry }]),
  ...grammarConcepts.map((c) => [c.id, c]),
  // Words of English Challenge. They have no lesson: they enter the review from a round or from the library.
  ...digitalConcepts.map((c) => [c.id, c]),
]);

export const items = new Map();
for (const list of byCard.values()) for (const a of list) items.set(a.id, a);
for (const lesson of lessons.values()) for (const s of STAGES.slice(1)) for (const a of lesson.stages[s]) if (!items.has(a.id)) items.set(a.id, a);
for (const a of digitalItems) items.set(a.id, a);

export const itemsByConcept = new Map();
for (const a of items.values()) itemsByConcept.set(a.concept, [...(itemsByConcept.get(a.concept) || []), a]);

export const lessonItems = (lesson) => STAGES.slice(1).flatMap((s) => lesson.stages[s]);
const digitalCard = new Map(digitalCards.map((c) => [c.id, c]));
export const cardById = (id) => cardIndex.get(id) || digitalCard.get(id) || null;
export const libraryCards = [...cards, ...digitalCards];

// Full cards grouped by entry: every meaning of one phrasal verb together.
export function entryDetail(entry) {
  const word = digitalCard.get(entry);
  if (word) return { entry, term: word.term, type: word.type, digital: true, senses: [{ id: word.id, kind: word.type, level: word.level, term: word.term, def: word.def, es: word.es, examples: word.ex.map(([, text]) => ({ text })) }] };
  const list = cards.filter((c) => c.entry === entry);
  if (!list.length) return null;
  return { entry, term: list[0].term, type: list[0].type, note: notes.get(entry)?.note, compare: notes.get(entry)?.compare, senses: list.map(cardPanel) };
}
