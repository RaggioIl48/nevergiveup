// Which questions a round asks, and what a learner's history says about their level. Pure functions; the server owns them.
// history: Map of question id -> { seen, correct, last_ok, last_at }.
import { shuffle } from "../index.js";
import { stableShuffle } from "../course/activities.js";
import { CATEGORIES, LEVELS, MODES } from "./categories.js";
import { bank, digitalIndex } from "./bank.js";

const CLEAR = { answered: 12, percent: 75 };
const inOrder = (list) => [...list].sort((a, b) => a.level - b.level || a.difficulty - b.difficulty);

// A level is cleared with enough different questions whose last answer was right. Play starts at the learner's own level.
export function levelProgress(history, start = 1) {
  const seen = new Map(LEVELS.map((_, i) => [i + 1, { answered: 0, right: 0 }]));
  for (const [id, h] of history) {
    const q = digitalIndex.get(id);
    if (!q) continue;
    seen.get(q.level).answered += 1;
    seen.get(q.level).right += h.last_ok ? 1 : 0;
  }
  const cleared = (l) => { const s = seen.get(l); return s.answered >= CLEAR.answered && (s.right / s.answered) * 100 >= CLEAR.percent; };
  let level = Math.min(Math.max(start, 1), LEVELS.length);
  while (level < LEVELS.length && cleared(level)) level += 1;
  return { level, name: LEVELS[level - 1], ...seen.get(level), need: CLEAR.answered, percent: CLEAR.percent, top: level === LEVELS.length && cleared(level) };
}

export const missedIds = (history) => [...history].filter(([id, h]) => !h.last_ok && digitalIndex.has(id)).sort((a, b) => a[1].last_at - b[1].last_at).map(([id]) => id);

// How far each question of a round is from the learner's level: one easier start, most at the level, one harder end.
const STEPS = { classic: [-1, 0, 0, 0, 0, 0, 0, 1], time: [-1, 0, 0, 0, 1] };
const QUICK = (q) => q.kind === "choice" && q.q.length <= 150;

export function pickRound({ mode, category = "digital", level, history = new Map(), day = "" }) {
  const { size } = MODES[mode];
  // Everyone at the same level gets the same daily round, so it can be compared.
  if (mode === "daily") {
    // Eight of the categories, a different eight each day, so the round stays the size it was.
    return inOrder(stableShuffle(CATEGORIES, day).slice(0, MODES.daily.size).map((c, i) => {
      const want = Math.min(LEVELS.length, Math.max(1, level + [0, -1, 0, 0, 1, 0, 0, 0][i]));
      return stableShuffle(bank.filter((q) => q.category === c.id && q.level === want && q.kind !== "match"), `${day}:${c.id}`)[0];
    }));
  }
  const usable = bank.filter((q) => (category === "digital" || q.category === category) && (mode !== "time" || QUICK(q)));
  if (mode === "mistakes") return inOrder(missedIds(history).map((id) => digitalIndex.get(id)).filter((q) => usable.includes(q)).slice(0, size));

  // Never asked first, then the ones asked longest ago.
  const pool = shuffle(usable).sort((a, b) => (history.get(a.id)?.last_at || 0) - (history.get(b.id)?.last_at || 0));
  const picked = [];
  const count = {};
  const take = (want) => {
    const left = pool.filter((q) => !picked.includes(q));
    if (!left.length) return;
    const gap = Math.min(...left.map((q) => Math.abs(q.level - want)));
    const near = left.filter((q) => Math.abs(q.level - want) === gap);
    const age = (q) => (history.has(q.id) ? 1 : 0);
    const best = near.reduce((a, b) => (age(b) - age(a) || (count[b.category] || 0) - (count[a.category] || 0) || (b.format === picked.at(-1)?.format ? 1 : 0) - (a.format === picked.at(-1)?.format ? 1 : 0)) < 0 ? b : a);
    picked.push(best);
    count[best.category] = (count[best.category] || 0) + 1;
  };
  if (mode === "ladder") LEVELS.forEach((_, i) => { for (let n = 0; n < size / LEVELS.length; n += 1) take(i + 1); });
  else {
    if (mode === "classic") shuffle(missedIds(history).map((id) => digitalIndex.get(id)).filter((q) => usable.includes(q))).slice(0, 2).forEach((q) => { picked.push(q); count[q.category] = (count[q.category] || 0) + 1; });
    for (let n = 0; picked.length < Math.min(size, usable.length); n += 1) take(Math.min(LEVELS.length, Math.max(1, level + STEPS[mode][n % STEPS[mode].length])));
  }
  return inOrder(picked);
}
