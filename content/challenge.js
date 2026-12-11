// English Challenge: rounds built only from questions that already exist in the lessons, so every question has been
// checked and every answer has an explanation. Server side only.
import { items, concepts, lessons, LEVELS } from "./course/index.js";
import { units, shuffle } from "./index.js";

export const CATEGORIES = [
  { id: "vocabulary", name: "Vocabulary" }, { id: "phrasal-verbs", name: "Phrasal verbs" }, { id: "grammar", name: "Grammar" },
  { id: "listening", name: "Listening" }, { id: "reading", name: "Reading" }, { id: "expressions", name: "Expressions" },
  { id: "idioms", name: "Idioms" }, { id: "sentences", name: "Sentence building" }, { id: "real-life", name: "Real-life English" }, { id: "advanced", name: "Advanced English" },
];

export const MODES = {
  classic: { name: "Classic", size: 10 },
  time: { name: "Against the clock", size: 40, seconds: 60 },
  ladder: { name: "Ladder", size: 30, lives: 3 },
};

const PLAYABLE = ["choice", "listen", "read", "dialogue", "fix", "order"];
// Nothing to read aloud or build word by word while a clock runs.
const QUICK = ["choice", "fix"];
const BY_KIND = { listen: "listening", dialogue: "listening", read: "reading", order: "sentences" };
const BY_TYPE = { pv: "phrasal-verbs", idiom: "idioms", expression: "expressions", grammar: "grammar" };
const BY_UNIT = { u3: "real-life", u7: "advanced", u8: "vocabulary", u9: "advanced", u10: "advanced" };

const levelOf = (name) => LEVELS.indexOf(name) + 1;
const lessonOf = new Map([...lessons.values()].flatMap((l) => Object.values(l.stages).flat().map((a) => [a.id, l])));

const bank = [
  ...[...items.values()].filter((a) => PLAYABLE.includes(a.kind)).map((a) => {
    const concept = concepts.get(a.concept);
    // Classes written by hand ask about a lesson: without its explanation, the "notice" questions do not stand alone.
    const level = concept.level;
    const category = concept.type === "grammar" && ["C1", "C2"].includes(level) ? "advanced"
      : concept.type === "grammar" && level === "A1" && a.kind !== "fix" ? "real-life"
        : BY_KIND[a.kind] || BY_TYPE[concept.type] || "vocabulary";
    return { ...a, hints: undefined, level: levelOf(level), category };
  }).filter((a) => !(lessonOf.get(a.id)?.stages.understand[0].id === a.id && a.id.endsWith("-1"))),
  ...units.flatMap((u) => u.lessons.flatMap((l) => l.pool.filter((a) => PLAYABLE.includes(a.kind)).map((a) => ({ ...a, level: levelOf(u.level), category: BY_KIND[a.kind] || BY_UNIT[u.id] || "grammar" })))),
];
export const bankIndex = new Map(bank.map((q) => [q.id, q]));
export const bankFor = (category) => (category === "mixed" ? bank : bank.filter((q) => q.category === category));

// level: the learner's level, 1 (A1) to 6 (C2).
export function pickQuestions({ mode, category, level, avoid = [], failed = [] }) {
  const { size } = MODES[mode];
  const usable = bankFor(category).filter((q) => mode !== "time" || QUICK.includes(q.kind) || category !== "mixed");
  const skip = new Set(avoid);
  const fresh = shuffle(usable.filter((q) => !skip.has(q.id)));
  const pool = fresh.length >= size ? fresh : [...fresh, ...shuffle(usable.filter((q) => skip.has(q.id)))];
  let picked;
  if (mode === "ladder") {
    const perLevel = Math.ceil(size / LEVELS.length);
    picked = LEVELS.flatMap((_, i) => pool.filter((q) => q.level === i + 1).slice(0, perLevel));
  } else {
    // Two questions missed before, then the ones closest to the learner's level.
    const back = shuffle(failed.map((id) => bankIndex.get(id)).filter((q) => q && usable.some((u) => u.id === q.id))).slice(0, 2);
    const near = pool.filter((q) => !back.includes(q)).map((q) => [Math.abs(q.level - level), q]).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
    picked = [...back, ...near].slice(0, size);
  }
  // In a mixed round, avoid asking twice about the same thing in a row.
  return picked.sort((a, b) => a.level - b.level);
}
