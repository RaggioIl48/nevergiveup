// What one learner knows about one concept, and when to ask again. Pure functions: the server stores the result.
export const DAY = 86400000;
export const RUNGS = ["recognise", "understand", "recall", "apply", "produce"];
export const STATES = ["new", "learning", "recognised", "usable", "mastered"];

// Days a memory lasts grow more when the retrieval was harder.
const GROWTH = { recognise: 1.6, understand: 1.8, recall: 2.2, apply: 2.5, produce: 2.7 };
const MAX_DAYS = 180;
const RETAINED_DAYS = 21;
// Kinds of task, not situations: changing the tense of a sentence does not show the word works in a new context.
const TASKS = new Set(["tenses", "register", "translation", "recall", "accuracy"]);
// Due a little before the exact time, so an evening lesson can be reviewed the next afternoon.
const SLACK = 4 * 3600 * 1000;

const empty = () => ({ ev: Object.fromEntries(RUNGS.map((r) => [r, 0])), ctx: [], stability: 0, kept: 0, last: 0, due: 0, reps: 0, lapses: 0, recent: [] });

export function answer(state, { ok, rung, ctx, id, now = Date.now(), hinted = false }) {
  const s = structuredClone(state || empty());
  const first = !s.last;
  const elapsed = (now - s.last) / DAY;
  s.reps += 1;
  if (id) s.recent = [...s.recent.filter((x) => x !== id), id].slice(-4);
  if (ok) {
    const shown = hinted && RUNGS.indexOf(rung) > 1 ? "understand" : rung;
    s.ev[shown] += 1;
    if (RUNGS.indexOf(shown) > 1 && ctx && !TASKS.has(ctx) && !s.ctx.includes(ctx)) s.ctx.push(ctx);
    if (!first) s.kept = Math.max(s.kept || 0, elapsed);
    if (first || s.stability === 0) s.stability = 1;
    // Only a retrieval after a real wait says something about memory; repeats in the same sitting do not.
    else if (elapsed >= Math.max(0.5, s.stability / 2)) {
      const ease = Math.max(0.5, 1 - s.lapses * 0.1);
      const held = Math.min(Math.max(s.stability, elapsed), s.stability * 2);
      s.stability = Math.min(MAX_DAYS, held * (1 + (GROWTH[shown] - 1) * ease));
    // After a miss it is asked again the next day. Getting it right then moves it on, without a longer interval.
    } else if (!isDue(s, now)) return s;
  } else {
    s.ev[rung] = Math.max(0, s.ev[rung] - 1);
    if (!first && elapsed >= 0.5) s.lapses += 1;
    s.kept = 0;
    s.stability = Math.max(1, Math.min(RETAINED_DAYS * 0.6, s.stability * 0.35));
  }
  s.last = now;
  s.due = now + (ok ? s.stability : 1) * DAY - SLACK;
  return s;
}

export function stateOf(s) {
  if (!s || !s.reps) return "new";
  const usable = s.ev.recall > 0 && s.ev.apply > 0 && s.ctx.length >= 2;
  if (usable && s.ev.produce > 0 && s.stability >= RETAINED_DAYS && s.kept >= RETAINED_DAYS - 1) return "mastered";
  if (usable) return "usable";
  return RUNGS.some((r) => s.ev[r] > 0) ? "recognised" : "learning";
}

export const isDue = (s, now = Date.now()) => Boolean(s?.due) && s.due <= now;

// What to practise next: the first rung without evidence, then the least practised of the demanding ones.
export function weakestRung(s) {
  if (!s) return RUNGS[0];
  return RUNGS.find((r) => !s.ev[r]) || RUNGS.slice(2).reduce((a, b) => (s.ev[b] < s.ev[a] ? b : a));
}
