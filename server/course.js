// Course API: lessons, mastery per concept, daily review, checked production and English Challenge.
// The server marks every answer itself; the browser only marks to show feedback at once.
import { randomUUID } from "node:crypto";
import { units, lessons, lessonItems, items, itemsByConcept, concepts, cards, cardById, entryDetail, LEVELS } from "../content/course/index.js";
import { usesTarget } from "../content/course/activities.js";
import { answer, stateOf, isDue, weakestRung, RUNGS, STATES } from "../content/course/mastery.js";
import { units as practiceUnits, itemIndex } from "../content/index.js";
import { lessonBriefs } from "../content/lesson-briefs.js";
import { grade, normalize } from "../content/grade.js";
import { shadowingItems } from "../content/shadowing.js";
import { CATEGORIES, MODES, bankIndex, pickQuestions } from "../content/challenge.js";

const PASS = 80;
const REVIEW_SIZE = 12;
const CHECKS_PER_DAY = 60;
const SKILL_DAYS = 28;
const DAY = 86400000;

export function mountCourse(app, { db, requireUser, addXp, tzOf, localDay, coach, recordResults, practiceUnlocked }) {
  const statesOf = (userId) => new Map(db.prepare("SELECT concept_id, state FROM concepts WHERE user_id = ?").all(userId).filter((r) => concepts.has(r.concept_id)).map((r) => [r.concept_id, JSON.parse(r.state)]));
  const bestOf = (userId) => Object.fromEntries(db.prepare("SELECT lesson_id, best FROM progress WHERE user_id = ?").all(userId).map((r) => [r.lesson_id, r.best]));
  const saveState = (userId, id, state) => db.prepare("INSERT INTO concepts (user_id, concept_id, state, due_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, concept_id) DO UPDATE SET state = excluded.state, due_at = excluded.due_at").run(userId, id, JSON.stringify(state), Math.round(state.due));
  const countSkill = (userId, offset, skill, ok) => db.prepare("INSERT INTO skill_days (user_id, day, skill, ok, total) VALUES (?, ?, ?, ?, 1) ON CONFLICT(user_id, day, skill) DO UPDATE SET ok = ok + excluded.ok, total = total + 1").run(userId, localDay(offset), skill, ok ? 1 : 0);
  const levelIndex = (user) => Math.max(0, LEVELS.indexOf(String(user.level || "A1").slice(0, 2)));
  const inOneGo = (fn) => { db.exec("BEGIN"); try { const out = fn(); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } };

  // Marks a list of { id, response, hinted } and updates what the learner knows. Returns [{ item, ok }], or null if invalid.
  const mark = (answers, find, max) => {
    if (!Array.isArray(answers) || !answers.length || answers.length > max) return null;
    const seen = new Set();
    const out = [];
    for (const a of answers) {
      const item = typeof a?.id === "string" ? find(a.id) : null;
      if (!item || item.kind === "produce" || seen.has(a.id)) return null;
      seen.add(a.id);
      out.push({ item, ok: grade(item, a.response), hinted: a.hinted === true });
    }
    return out;
  };
  const learn = (userId, offset, marked) => {
    const states = statesOf(userId);
    for (const { item, ok, hinted } of marked) {
      if (!item.concept) continue;
      const next = answer(states.get(item.concept), { ok, hinted, rung: item.rung, ctx: item.ctx, id: item.id });
      states.set(item.concept, next);
      saveState(userId, item.concept, next);
      countSkill(userId, offset, item.skill, ok);
    }
    return states;
  };

  // Both kinds of lesson in one path. New lessons open inside their unit; a level opens with the learner's
  // level check, or when every new unit of the level below is finished.
  const pathOf = (user) => {
    const best = bestOf(user.id);
    const passed = (id) => (best[id] ?? 0) >= PASS;
    const mine = levelIndex(user);
    let below = true;
    const levels = LEVELS.map((level, li) => {
      const own = units.filter((u) => u.level === level);
      const open = li <= mine || below;
      const course = own.map((u) => ({
        id: u.id, title: u.title, goal: u.goal, kind: "course",
        lessons: u.lessons.map((l, i) => ({ ...l, kind: "course", best: best[l.id] ?? null, state: passed(l.id) ? "done" : best[l.id] != null || (open && (i === 0 || passed(u.lessons[i - 1].id))) ? "open" : "locked" })),
      }));
      below = open && own.every((u) => u.lessons.every((l) => passed(l.id)));
      const practice = practiceUnits.filter((u) => u.level === level).map((u) => ({
        id: u.id, title: u.title, goal: u.focus, kind: "practice",
        lessons: u.lessons.map((l) => ({ id: l.id, title: l.title, goal: lessonBriefs[l.id].goal, kind: "practice", minutes: 5, best: best[l.id] ?? null, state: passed(l.id) ? "done" : practiceUnlocked(user, best, l.id) ? "open" : "locked" })),
      }));
      const all = [...course, ...practice];
      const list = all.flatMap((u) => u.lessons);
      return { level, units: all, done: list.filter((l) => l.state === "done").length, total: list.length };
    });
    const inOrder = [...levels.slice(mine), ...levels.slice(0, mine)];
    const next = inOrder.flatMap((l) => l.units.flatMap((u) => u.lessons.map((x) => ({ ...x, level: l.level, unit: u.title })))).find((l) => l.state === "open") || null;
    return { levels, next, level: levels[mine] };
  };

  const summary = (user, offset) => {
    const states = [...statesOf(user.id).values()];
    const { next, level } = pathOf(user);
    const since = localDay(offset, SKILL_DAYS - 1);
    const skills = db.prepare("SELECT skill, SUM(ok) AS ok, SUM(total) AS total FROM skill_days WHERE user_id = ? AND day >= ? GROUP BY skill").all(user.id, since)
      .filter((s) => s.total >= 5).map((s) => ({ skill: s.skill, total: s.total, percent: Math.round((s.ok / s.total) * 100) })).sort((a, b) => b.percent - a.percent);
    const count = Object.fromEntries(STATES.slice(1).map((name) => [name, states.filter((s) => stateOf(s) === name).length]));
    return { due: states.filter((s) => isDue(s)).length, states: count, concepts: concepts.size, skills, next, level: { level: level.level, done: level.done, total: level.total } };
  };

  app.get("/api/course", requireUser, (req, res) => res.json(pathOf(req.user)));

  app.get("/api/course/lesson/:id", requireUser, (req, res) => {
    const lesson = lessons.get(req.params.id);
    if (!lesson) return res.status(404).json({ error: "Lesson not found" });
    const entry = pathOf(req.user).levels.flatMap((l) => l.units.flatMap((u) => u.lessons)).find((l) => l.id === lesson.id);
    if (entry.state === "locked") return res.status(403).json({ error: "Finish the lesson before this one first" });
    res.json({ lesson: { ...lesson, conceptNames: lesson.concepts.map((id) => concepts.get(id)).map(({ id, term, es }) => ({ id, term, es })) } });
  });

  app.post("/api/course/lesson", requireUser, (req, res) => {
    const lesson = lessons.get(req.body?.lessonId);
    if (!lesson) return res.status(400).json({ error: "Unknown lesson" });
    const entry = pathOf(req.user).levels.flatMap((l) => l.units.flatMap((u) => u.lessons)).find((l) => l.id === lesson.id);
    if (entry.state === "locked") return res.status(403).json({ error: "Lesson is locked" });
    const asked = new Map(lessonItems(lesson).filter((a) => a.kind !== "produce").map((a) => [a.id, a]));
    const marked = mark(req.body.answers, (id) => asked.get(id), asked.size);
    if (!marked || marked.length !== asked.size) return res.status(400).json({ error: "Invalid answers" });
    const offset = tzOf(req);
    const correct = marked.filter((m) => m.ok).length;
    const score = Math.round((correct / marked.length) * 100);
    const base = 10 + correct * 2;
    const gained = entry.best == null ? base : Math.round(base * 0.3);
    const states = inOneGo(() => {
      db.prepare("INSERT INTO progress (user_id, lesson_id, best) VALUES (?, ?, ?) ON CONFLICT(user_id, lesson_id) DO UPDATE SET best = MAX(best, excluded.best), plays = plays + 1").run(req.user.id, lesson.id, score);
      addXp(req.user.id, gained, offset);
      return learn(req.user.id, offset, marked);
    });
    res.json({
      score, gained, passed: score >= PASS, missed: marked.filter((m) => !m.ok).map((m) => m.item.id), next: pathOf(req.user).next,
      concepts: lesson.concepts.map((id) => ({ id, term: concepts.get(id).term, es: concepts.get(id).es, state: stateOf(states.get(id)), due: states.get(id)?.due ?? null })),
    });
  });

  // For one concept: the weakest rung first, in a context and an activity that were not used recently.
  const choose = (concept, state) => {
    const want = RUNGS.indexOf(weakestRung(state));
    const pool = (itemsByConcept.get(concept) || []).filter((a) => a.kind !== "produce" && !state?.recent.includes(a.id));
    const cost = (a) => Math.abs(RUNGS.indexOf(a.rung) - want) * 2 + (state?.ctx.includes(a.ctx) ? 1 : 0) + Math.random() * 0.9;
    return pool.map((a) => [cost(a), a]).sort((a, b) => a[0] - b[0])[0]?.[1];
  };

  app.get("/api/course/review", requireUser, (req, res) => {
    const due = [...statesOf(req.user.id)].filter(([, s]) => isDue(s)).sort((a, b) => a[1].due - b[1].due);
    const batch = due.slice(0, REVIEW_SIZE);
    // One optional sentence of their own, for something they already use well but have not produced yet.
    const ready = batch.find(([, s]) => weakestRung(s) === "produce");
    const produce = ready && itemsByConcept.get(ready[0]).find((a) => a.kind === "produce");
    res.json({ items: batch.map(([id, s]) => choose(id, s)).filter(Boolean), produce: produce || null, due: due.length });
  });

  app.post("/api/course/review", requireUser, (req, res) => {
    const marked = mark(req.body?.answers, (id) => items.get(id), 40);
    if (!marked) return res.status(400).json({ error: "Invalid answers" });
    const correct = marked.filter((m) => m.ok).length;
    // Points only for what needed practice: repeating the same answers the same day earns nothing.
    const before = statesOf(req.user.id);
    const gained = marked.filter((m) => m.ok && (!before.has(m.item.concept) || isDue(before.get(m.item.concept)))).length * 2;
    const states = inOneGo(() => { if (gained) addXp(req.user.id, gained, tzOf(req)); return learn(req.user.id, tzOf(req), marked); });
    res.json({ correct, gained, concepts: [...new Set(marked.map((m) => m.item.concept))].map((id) => ({ id, term: concepts.get(id).term, es: concepts.get(id).es, state: stateOf(states.get(id)), due: states.get(id).due })) });
  });

  const LIBRARY = { "phrasal-verbs": (c) => c.type === "pv", vocabulary: (c) => c.type !== "pv" };
  app.get("/api/course/library/:kind", requireUser, (req, res) => {
    const keep = Object.hasOwn(LIBRARY, req.params.kind) && LIBRARY[req.params.kind];
    if (!keep) return res.status(404).json({ error: "Not found" });
    const states = statesOf(req.user.id);
    const entries = new Map();
    for (const c of cards.filter(keep)) {
      const e = entries.get(c.entry) || { entry: c.entry, term: c.term, type: c.type, level: c.level, senses: [] };
      e.senses.push({ id: c.id, def: c.def, es: c.es, level: c.level, state: stateOf(states.get(c.id)) });
      entries.set(c.entry, e);
    }
    res.json({ entries: [...entries.values()] });
  });

  // Real recordings in Shadowing where the expression is heard.
  // Checked by hand: the recording with "take up" uses it for space, which is not the meaning on the card.
  const voices = new Map([["take-up", []]]);
  const voicesFor = (entry) => {
    if (!voices.has(entry)) {
      const list = cards.filter((c) => c.entry === entry);
      voices.set(entry, shadowingItems.flatMap((item) => {
        const line = item.sentences.find((s) => list.some((c) => usesTarget(s.text, c)));
        return line ? [{ id: item.id, title: item.title, level: item.level, text: line.text }] : [];
      }).slice(0, 3));
    }
    return voices.get(entry);
  };

  app.get("/api/course/entry/:entry", requireUser, (req, res) => {
    const detail = entryDetail(req.params.entry);
    if (!detail) return res.status(404).json({ error: "Not found" });
    const states = statesOf(req.user.id);
    // A short session that visits every meaning and several kinds of activity.
    const practice = [];
    for (let round = 0; practice.length < 8 && round < 6; round += 1) {
      for (const s of detail.senses) {
        const st = states.get(s.id);
        const skip = new Set([...practice.map((p) => p.id), ...(st?.recent || [])]);
        const kinds = new Set(practice.map((p) => p.kind));
        const options = itemsByConcept.get(s.id).filter((a) => a.kind !== "produce" && !skip.has(a.id));
        const pick = options.find((a) => !kinds.has(a.kind)) || options[0];
        if (pick && practice.length < 8) practice.push(pick);
      }
    }
    practice.sort((a, b) => RUNGS.indexOf(a.rung) - RUNGS.indexOf(b.rung));
    const produce = detail.senses.map((s) => items.get(`${s.id}#produce`));
    res.json({ ...detail, voices: voicesFor(detail.entry), senses: detail.senses.map((s) => ({ ...s, state: stateOf(states.get(s.id)), due: states.get(s.id)?.due ?? null })), practice, produce });
  });

  // Free production. It counts only when the target is there, in the learner's own words, and the AI confirms that
  // its meaning and form are right. Without the AI it is practice, not evidence.
  const checks = new Map();
  const spend = (userId) => {
    const key = `${userId}:${new Date().toISOString().slice(0, 10)}`;
    const used = checks.get(key) || 0;
    if (used >= CHECKS_PER_DAY) return false;
    if (checks.size > 5000) checks.clear();
    checks.set(key, used + 1);
    return true;
  };
  const recordProduction = (userId, offset, conceptId, ok, spoken) => {
    const next = answer(statesOf(userId).get(conceptId), { ok, rung: "produce", ctx: spoken ? "speaking" : "writing", id: `${conceptId}#produce` });
    saveState(userId, conceptId, next);
    countSkill(userId, offset, spoken ? "speaking" : "writing", ok);
    return next;
  };
  const checkUse = async (user, offset, conceptId, text, spoken, task = "") => {
    const concept = concepts.get(conceptId);
    if (!coach.available() || !coach.checkUse || !spend(user.id)) return { checked: false };
    try {
      const r = await coach.checkUse({ target: concept.term, meaning: concept.def || concept.es, text, task, spoken });
      const state = recordProduction(user.id, offset, conceptId, r.correct === true, spoken);
      return { checked: true, ...r, state: stateOf(state) };
    } catch (error) {
      console.error("production check failed:", error.message);
      return { checked: false };
    }
  };

  app.post("/api/course/produce", requireUser, async (req, res) => {
    const item = items.get(req.body?.id);
    const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 1500) : "";
    if (item?.kind !== "produce" || !text) return res.status(400).json({ error: "Invalid request" });
    if (text.split(/\s+/).length < 5) return res.status(400).json({ error: "Write at least one complete sentence" });
    const card = cardById(item.concept);
    const own = !normalize(item.model).includes(normalize(text)) && normalize(text) !== normalize(item.model);
    const used = card ? usesTarget(text, card) : true;
    if (!own || !used) return res.json({ own, used, checked: false });
    const before = statesOf(req.user.id).get(item.concept);
    const result = await checkUse(req.user, tzOf(req), item.concept, text, req.body.spoken === true, item.q);
    const gained = result.correct && (!before?.ev.produce || isDue(before)) ? 5 : 0;
    if (gained) addXp(req.user.id, gained, tzOf(req));
    res.json({ own, used, gained, ...result });
  });

  app.get("/api/course/task/:concept", requireUser, (req, res) => {
    const item = itemsByConcept.get(req.params.concept)?.find((a) => a.kind === "produce");
    if (!item) return res.status(404).json({ error: "Not found" });
    const c = concepts.get(item.concept);
    res.json({ concept: c.id, term: c.term, def: c.def || c.es, es: c.es, level: c.level, q: item.q });
  });

  // English Challenge. A game is a fixed list of questions; a run is one person's result, so friends can share a game.
  app.get("/api/challenge", requireUser, (req, res) => {
    const runs = db.prepare("SELECT mode, correct, total, best_streak, by_category FROM challenge_runs WHERE user_id = ?").all(req.user.id);
    const totals = {};
    for (const r of runs) for (const [id, [ok, n]] of Object.entries(JSON.parse(r.by_category))) { totals[id] ||= [0, 0]; totals[id][0] += ok; totals[id][1] += n; }
    res.json({
      games: runs.length, bestStreak: Math.max(0, ...runs.map((r) => r.best_streak)),
      best: Object.fromEntries(Object.keys(MODES).map((m) => [m, Math.max(0, ...runs.filter((r) => r.mode === m).map((r) => r.correct))])),
      categories: CATEGORIES.map((c) => ({ ...c, correct: totals[c.id]?.[0] || 0, played: totals[c.id]?.[1] || 0 })),
    });
  });

  app.post("/api/challenge", requireUser, (req, res) => {
    const { mode, category = "mixed" } = req.body || {};
    if (typeof mode !== "string" || !Object.hasOwn(MODES, mode) || (category !== "mixed" && !CATEGORIES.some((c) => c.id === category))) return res.status(400).json({ error: "Invalid challenge" });
    const recent = db.prepare("SELECT items FROM challenge_games WHERE created_by = ? ORDER BY created_at DESC, rowid DESC LIMIT 4").all(req.user.id).flatMap((g) => JSON.parse(g.items));
    const weak = [...statesOf(req.user.id)].filter(([, s]) => s.lapses > 0 || stateOf(s) === "learning").flatMap(([id]) => itemsByConcept.get(id).map((a) => a.id));
    const failed = [...db.prepare("SELECT item_id FROM mistakes WHERE user_id = ? AND box = 0").all(req.user.id).map((r) => r.item_id), ...weak];
    const list = pickQuestions({ mode, category, level: levelIndex(req.user) + 1, avoid: recent, failed });
    const id = randomUUID();
    db.prepare("INSERT INTO challenge_games (id, created_by, mode, category, items, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, req.user.id, mode, category, JSON.stringify(list.map((q) => q.id)), Date.now());
    // Old rounds are only needed to avoid repeats; results live in challenge_runs.
    db.prepare("DELETE FROM challenge_games WHERE created_by = ? AND id NOT IN (SELECT id FROM challenge_games WHERE created_by = ? ORDER BY created_at DESC, rowid DESC LIMIT 20)").run(req.user.id, req.user.id);
    res.json({ id, mode, category, seconds: MODES[mode].seconds, lives: MODES[mode].lives, items: list });
  });

  app.post("/api/challenge/:id", requireUser, (req, res) => {
    const game = db.prepare("SELECT * FROM challenge_games WHERE id = ?").get(req.params.id);
    if (!game) return res.status(404).json({ error: "Challenge not found" });
    if (db.prepare("SELECT 1 FROM challenge_runs WHERE game_id = ? AND user_id = ?").get(game.id, req.user.id)) return res.status(409).json({ error: "This round already has a score" });
    const order = JSON.parse(game.items);
    const given = Array.isArray(req.body?.answers) ? req.body.answers : [];
    if (given.some((a, i) => a?.id !== order[i])) return res.status(400).json({ error: "Invalid answers" });
    let marked = mark(given, (id) => bankIndex.get(id), order.length);
    if (!marked) return res.status(400).json({ error: "Invalid answers" });
    const { lives } = MODES[game.mode];
    let misses = 0, streak = 0, bestStreak = 0;
    const end = lives ? marked.findIndex((m) => !m.ok && (misses += 1) === lives) : -1;
    if (end >= 0) marked = marked.slice(0, end + 1);
    const byCategory = {};
    for (const { item, ok } of marked) {
      streak = ok ? streak + 1 : 0;
      bestStreak = Math.max(bestStreak, streak);
      byCategory[item.category] ||= [0, 0];
      byCategory[item.category][0] += ok ? 1 : 0;
      byCategory[item.category][1] += 1;
    }
    const correct = marked.filter((m) => m.ok).length;
    const gained = Math.min(40, correct * 2);
    const offset = tzOf(req);
    inOneGo(() => {
      db.prepare("INSERT INTO challenge_runs (game_id, user_id, mode, correct, total, best_streak, by_category, finished_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(game.id, req.user.id, game.mode, correct, marked.length, bestStreak, JSON.stringify(byCategory), Date.now());
      addXp(req.user.id, gained, offset);
      // A miss always comes back in the review. A lucky guess about something never studied proves nothing, so it is
      // not recorded as knowledge.
      const known = statesOf(req.user.id);
      learn(req.user.id, offset, marked.filter((m) => m.item.concept && (!m.ok || known.has(m.item.concept))));
      recordResults(req.user.id, marked.filter((m) => itemIndex.has(m.item.id)).map((m) => ({ id: m.item.id, ok: m.ok })), false);
    });
    res.json({ correct, total: marked.length, bestStreak, gained, missed: marked.filter((m) => !m.ok).map((m) => m.item.id) });
  });

  return { summary, checkUse, conceptCard: cardById, usesTarget };
}
