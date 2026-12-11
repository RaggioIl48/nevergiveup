// Level test routes. The server draws the tasks, keeps the answers and works out the score: the browser never sees a key.
// One part is sent at a time, so a learner can stop between parts and go on later, on another device too.
import { randomUUID } from "node:crypto";
import { MODULES, moduleById, taskById, publicTask, drawModule, cleanAnswer, scoreTest, answeredShare } from "../content/placement/engine.js";

const KEEP_OPEN = 7 * 86400000;
const KEEP_RESULTS = 6;
const REVIEWS_PER_DAY = 12;
const ENOUGH = 0.5; // less than this part answered says nothing about the learner
const CAN_SKIP = ["listening", "speaking"];
const wordsIn = (text) => (text.match(/[A-Za-z'’]+/g) || []).length;

export function mountPlacement(app, { db, requireUser, addXp, tzOf, coach }) {
  const read = (row) => row && { ...row, state: JSON.parse(row.state), result: row.result ? JSON.parse(row.result) : null };
  const openTest = (userId) => {
    const row = read(db.prepare("SELECT * FROM placement_tests WHERE user_id = ? AND finished_at IS NULL ORDER BY created_at DESC LIMIT 1").get(userId));
    // A test left for a week says little about today, and a new version may no longer have its tasks.
    return row && row.created_at > Date.now() - KEEP_OPEN && Object.values(row.state.modules).flat().every((id) => taskById.has(id)) ? row : null;
  };
  const save = (test) => db.prepare("UPDATE placement_tests SET state = ?, result = ?, finished_at = ? WHERE id = ?").run(JSON.stringify(test.state), test.result ? JSON.stringify(test.result) : null, test.finished_at, test.id);
  const finished = (userId) => db.prepare("SELECT * FROM placement_tests WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC, rowid DESC").all(userId).map(read);
  const waiting = (test) => Object.entries(texts(test)).some(([id, t]) => t && !test.state.reviews[id]);
  const resultOf = (test) => ({ id: test.id, finishedAt: test.finished_at, ...test.result, waiting: waiting(test) && coach.available(), feedback: test.state.feedback });
  const view = (test) => {
    if (test.finished_at) return { id: test.id, result: resultOf(test) };
    const module = moduleById.get(test.state.at);
    return { id: test.id, step: MODULES.indexOf(module) + 1, steps: MODULES.length, module, canSkip: CAN_SKIP.includes(module.section), tasks: test.state.modules[module.id].map(publicTask) };
  };
  const enter = (test, id) => {
    const seen = new Set(finished(test.user_id).flatMap((t) => Object.values(t.state.modules).flat()));
    test.state.at = id;
    test.state.modules[id] = drawModule(id, test.state, { seen });
  };

  // What the coach has to read. An interview is one sample of speech, so its answers go together.
  function texts({ state }) {
    const out = {};
    for (const id of ["writing2", "writing3"]) {
      if (!state.modules[id]) continue;
      const task = taskById.get(state.modules[id][0]);
      out[id] = { prompt: `${task.q}${task.posts ? `\n${task.posts.map(([who, text]) => `${who}: ${text}`).join("\n")}` : ""}`, text: state.answers[task.id] || "", min: task.min };
    }
    if (state.modules.speaking2) {
      const list = state.modules.speaking2.map((id) => [taskById.get(id), state.answers[id]]).filter(([, a]) => a?.text);
      out.speaking2 = { prompt: `An interview with these questions: ${list.map(([t]) => t.q).join(" ")}`, text: list.map(([, a]) => a.text).join(" "), seconds: list.reduce((n, [, a]) => n + a.seconds, 0) };
    }
    return out;
  }
  // Some answers need no coach: an empty page is an A1 result, and too little speech is no evidence of any level.
  const settle = (test) => {
    for (const [id, t] of Object.entries(texts(test))) {
      if (id === "speaking2") { if (wordsIn(t.text) < 25) test.state.reviews[id] = { level: null, note: "There was too little speech in the interview to estimate a level." }; }
      else if (wordsIn(t.text) < 15) test.state.reviews[id] = { level: "A1", note: "The text was empty or very short." };
    }
  };
  // counted: whether this test sets the level. An almost empty one never does.
  const score = (test, counted) => { test.result = { ...scoreTest(test.state, test.state.reviews), counted }; };
  const place = (test) => { if (test.result.counted) db.prepare("UPDATE users SET level = ?, level_score = ? WHERE id = ?").run(test.result.cefr, test.result.score, test.user_id); };

  const finish = (test, user, offset) => {
    test.finished_at = Date.now();
    test.state.at = null;
    settle(test);
    const enough = answeredShare(test.state) >= ENOUGH;
    score(test, enough);
    const last = finished(user.id).find((t) => t.result.counted);
    const xp = !enough || (last && last.finished_at > Date.now() - 86400000) ? 0 : last ? 20 : 60;
    db.exec("BEGIN");
    try {
      save(test);
      place(test);
      addXp(user.id, xp, offset);
      // Empty tests never push a real result out.
      const all = finished(user.id);
      const keep = new Set([all[0], ...all.filter((t) => t.result.counted).slice(0, KEEP_RESULTS)].map((t) => t.id));
      for (const t of all) if (!keep.has(t.id)) db.prepare("DELETE FROM placement_tests WHERE id = ?").run(t.id);
      db.exec("COMMIT");
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };

  app.get("/api/placement", requireUser, (req, res) => {
    const open = openTest(req.user.id);
    res.json({
      parts: MODULES.map(({ id, section, title, minutes }) => ({ id, section, title, minutes })),
      open: open ? { id: open.id, step: MODULES.findIndex((m) => m.id === open.state.at) + 1, title: moduleById.get(open.state.at).title } : null,
      coach: coach.available(), results: finished(req.user.id).map(resultOf),
    });
  });

  app.post("/api/placement", requireUser, (req, res) => {
    const open = openTest(req.user.id);
    if (open && !req.body?.restart) return res.json(view(open));
    db.prepare("DELETE FROM placement_tests WHERE user_id = ? AND finished_at IS NULL").run(req.user.id);
    const test = { id: randomUUID(), user_id: req.user.id, state: { modules: {}, answers: {}, reviews: {}, feedback: {}, skipped: [] }, result: null, finished_at: null };
    enter(test, MODULES[0].id);
    db.prepare("INSERT INTO placement_tests (id, user_id, state, created_at) VALUES (?, ?, ?, ?)").run(test.id, test.user_id, JSON.stringify(test.state), Date.now());
    res.json(view(test));
  });

  const own = (req) => read(db.prepare("SELECT * FROM placement_tests WHERE id = ? AND user_id = ?").get(String(req.params.id), req.user.id));

  // Answers of one part. Sending a part twice does not move the test: the answer is where it really is.
  app.post("/api/placement/:id/part", requireUser, (req, res) => {
    const test = own(req);
    if (!test) return res.status(404).json({ error: "Level test not found" });
    const { module: id, answers, skip } = req.body || {};
    const current = moduleById.get(test.state.at);
    if (test.finished_at || id !== current.id) return res.json(view(test));
    let next = MODULES[MODULES.indexOf(current) + 1];
    if (skip === true) {
      if (!CAN_SKIP.includes(current.section)) return res.status(400).json({ error: "This part cannot be skipped" });
      test.state.skipped.push(current.section);
      for (const m of MODULES.filter((x) => x.section === current.section)) delete test.state.modules[m.id];
      next = MODULES.slice(MODULES.indexOf(current)).find((m) => m.section !== current.section);
    } else {
      if (!answers || typeof answers !== "object" || Array.isArray(answers)) return res.status(400).json({ error: "Invalid answers" });
      for (const task of test.state.modules[id].map((x) => taskById.get(x))) test.state.answers[task.id] = cleanAnswer(task, Object.hasOwn(answers, task.id) ? answers[task.id] : null);
    }
    if (next) { enter(test, next.id); save(test); } else finish(test, req.user, tzOf(req));
    res.json(view(test));
  });

  // The coach reads the texts and the interview after the test is safe in the database. If it fails, the learner can ask again.
  const busy = new Set();
  const used = new Map();
  app.post("/api/placement/:id/review", requireUser, async (req, res) => {
    const test = own(req);
    if (!test?.finished_at) return res.status(404).json({ error: "Level test not found" });
    if (busy.has(test.id)) return res.status(409).json({ error: "The coach is already reading your answers" });
    const todo = Object.entries(texts(test)).filter(([id]) => !test.state.reviews[id]);
    if (!todo.length || !coach.available()) return res.json(view(test));
    const key = `${req.user.id}:${new Date().toISOString().slice(0, 10)}`;
    if ((used.get(key) || 0) >= REVIEWS_PER_DAY) return res.status(429).json({ error: "The coach has read enough for today. Try again tomorrow." });
    if (used.size > 5000) used.clear();
    used.set(key, (used.get(key) || 0) + 1);
    busy.add(test.id);
    try {
      await Promise.all(todo.map(async ([id, t]) => {
        try {
          const f = id === "speaking2" ? await coach.review({ prompt: t.prompt, transcript: t.text, seconds: Math.max(1, t.seconds) })
            : await coach.reviewWriting({ prompt: t.prompt, text: t.text, words: wordsIn(t.text), min: t.min });
          if (typeof f?.level !== "string") throw new Error("no level in the reply");
          const measured = /^[ABC]/.test(f.level);
          test.state.reviews[id] = measured ? { level: f.level } : { level: null, note: f.level_reason || "The answer was not enough to estimate a level." };
          test.state.feedback[id] = { level: measured ? f.level : null, strengths: (f.strengths || []).slice(0, 2), fixes: (f.fixes || f.grammatical_errors || []).slice(0, 3).map(({ said, better, why }) => ({ said, better, why })) };
        } catch (e) { console.error(`level test review failed (${id}):`, e.message); }
      }));
      score(test, test.result.counted);
      save(test);
      // Only the newest result sets the level: an old test reviewed late must not move it back.
      if (finished(req.user.id).find((t) => t.result.counted)?.id === test.id) place(test);
      res.json(view(test));
    } finally { busy.delete(test.id); }
  });

  return { hasResult: (userId) => finished(userId).some((t) => t.result.counted) };
}
