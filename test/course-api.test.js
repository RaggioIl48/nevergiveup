import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";
import { dumpDb, restoreDb } from "../server/backup.js";
import { lessons, lessonItems, items } from "../content/course/index.js";
import { units as practiceUnits } from "../content/index.js";
import { DAY } from "../content/course/mastery.js";

async function boot({ level = null, coach = { available: () => false }, db = openDb(":memory:") } = {}) {
  const app = createApp(db, { inviteCode: "secret", distDir: "none", coach });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); s.unref(); });
  let cookie = "";
  const call = async (path, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    if (res.headers.get("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return { status: res.status, data: await res.json() };
  };
  await call("/register", { name: "Ana", password: "abcdef", invite: "secret" });
  if (level) db.prepare("UPDATE users SET level = ?").run(level);
  return { db, call, close: () => { server.closeAllConnections(); server.close(); } };
}
const right = (a) => (typeof a.a === "number" ? a.a : a.kind === "shadow" ? 1 : a.a[0]);
const solve = (lesson, wrong = []) => lessonItems(lesson).filter((a) => a.kind !== "produce").map((a) => ({ id: a.id, response: wrong.includes(a.id) ? (typeof a.a === "number" ? (a.a + 1) % (a.options?.length || a.a + 2) : a.kind === "shadow" ? 0 : "nonsense") : right(a) }));
const later = (db, days) => db.prepare("UPDATE concepts SET due_at = due_at - ?, state = json_set(state, '$.last', json_extract(state, '$.last') - ?, '$.due', json_extract(state, '$.due') - ?)").run(days * DAY, days * DAY, days * DAY);

test("path: six levels, new and original lessons together, opened by level and in order", async () => {
  const { call, close } = await boot({ level: "B1" });
  const { data } = await call("/course");
  assert.deepEqual(data.levels.map((l) => l.level), ["A1", "A2", "B1", "B2", "C1", "C2"]);
  const all = data.levels.flatMap((l) => l.units.flatMap((u) => u.lessons));
  assert.equal(all.filter((l) => l.kind === "practice").length, 30);
  const state = (id) => all.find((l) => l.id === id).state;
  assert.equal(state("a1-first-1"), "open");
  assert.equal(state("b1-phrasals-1"), "open");
  assert.equal(state("b1-phrasals-2"), "locked");
  assert.equal(state("b2-phrasals-1"), "locked");
  assert.equal(data.next.id, "b1-phrasals-1");
  assert.equal((await call("/course/lesson/b1-phrasals-2")).status, 403);
  assert.equal((await call("/course/lesson/nope")).status, 404);
  close();
});

test("lesson: the server marks the answers, saves concepts and opens the next lesson", async () => {
  const { call, db, close } = await boot({ level: "B1" });
  const { data } = await call("/course/lesson/b1-phrasals-1");
  assert.ok(data.lesson.learn.length && data.lesson.stages.produce.length);
  const lesson = lessons.get("b1-phrasals-1");
  const missed = lessonItems(lesson).find((a) => a.kind === "choice").id;
  assert.equal((await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson).slice(2) })).status, 400, "every activity is needed");
  const done = (await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson, [missed]) })).data;
  assert.ok(done.score < 100 && done.score >= 80 && done.passed && done.gained > 0);
  assert.deepEqual(done.missed, [missed]);
  assert.equal(done.concepts.length, 3);
  assert.ok(done.concepts.every((c) => c.state !== "mastered" && c.state !== "new"));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM concepts").get().n, 3);
  const path = (await call("/course")).data;
  assert.equal(path.next.id, "b1-phrasals-2");
  assert.equal((await call("/course/lesson/b1-phrasals-2")).status, 200);
  const again = (await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson) })).data;
  assert.ok(again.gained < done.gained, "repeating gives less XP");
  close();
});

test("lesson: a client cannot claim a wrong answer was right", async () => {
  const { call, close } = await boot({ level: "B1" });
  const lesson = lessons.get("b1-phrasals-1");
  const ids = lessonItems(lesson).filter((a) => a.kind !== "produce").map((a) => a.id);
  const done = (await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson, ids).map((a) => ({ ...a, ok: true })) })).data;
  assert.equal(done.score, 0);
  assert.equal(done.passed, false);
  close();
});

test("daily review: concepts come back when due, in an activity that was not just used, and then rest longer", async () => {
  const { call, db, close } = await boot({ level: "B1" });
  const lesson = lessons.get("b1-phrasals-1");
  await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson) });
  assert.equal((await call("/course/review")).data.items.length, 0, "nothing on the same day");
  const recent = db.prepare("SELECT state FROM concepts").all().flatMap((r) => JSON.parse(r.state).recent);
  later(db, 1);
  assert.equal((await call("/me")).data.course.due, 3);
  const { items: review, produce } = (await call("/course/review")).data;
  assert.equal(produce?.kind, "produce", "after a full lesson only production is missing");
  assert.equal(new Set(review.map((a) => a.concept)).size, 3);
  for (const a of review) assert.ok(!recent.includes(a.id), `${a.id} was just used`);
  const asked = review;
  const before = db.prepare("SELECT MAX(json_extract(state, '$.stability')) AS s FROM concepts").get().s;
  const res = await call("/course/review", { answers: asked.map((a) => ({ id: a.id, response: right(items.get(a.id)) })) });
  assert.equal(res.data.correct, asked.length);
  assert.ok(db.prepare("SELECT MAX(json_extract(state, '$.stability')) AS s FROM concepts").get().s > before);
  assert.ok(res.data.gained > 0);
  assert.equal((await call("/course/review")).data.items.length, 0, "what was just answered is not due any more");
  const again = await call("/course/review", { answers: asked.map((a) => ({ id: a.id, response: right(items.get(a.id)) })) });
  assert.equal(again.data.gained, 0, "repeating what is not due earns no points");
  assert.equal((await call("/challenge", { mode: ["classic"] })).status, 400);
  assert.equal((await call("/course/review", { answers: [{ id: "nope", response: 1 }] })).status, 400);
  close();
});

test("production: needs the target, the learner's own words and a confirmed correct use", async () => {
  let reply = { correct: true, comment: "Good." };
  let on = true;
  const { call, db, close } = await boot({ level: "B1", coach: { available: () => on, checkUse: async () => reply } });
  const id = "pv.give-up.stop-trying#produce";
  const say = (text) => call("/course/produce", { id, text }).then((r) => r.data);
  const evidence = () => JSON.parse(db.prepare("SELECT state FROM concepts").get()?.state || "{}").ev?.produce || 0;
  assert.equal((await say("I stopped because it was hard and I was tired.")).used, false);
  assert.equal((await say(items.get(id).model)).own, false, "copying the model is not producing");
  on = false;
  assert.equal((await say("I never gave up on learning to swim last summer.")).checked, false);
  assert.equal(evidence(), 0, "without a check there is no evidence");
  on = true;
  assert.equal((await say("I never gave up on learning to swim last summer.")).correct, true);
  assert.equal(evidence(), 1);
  reply = { correct: false, better: "give up", said: "gave up to swim", why: "Use -ing." };
  const bad = await say("Finally I gave up to swim in the cold sea.");
  assert.equal(bad.correct, false);
  assert.equal(bad.better, "give up");
  assert.equal(evidence(), 0);
  reply = Promise.reject(new Error("down"));
  reply.catch(() => {});
  assert.equal((await say("I never gave up on learning to swim last summer.")).checked, false);
  close();
});

test("library: one verb shows all its meanings, with the learner's own state for each", async () => {
  const { call, close } = await boot({ level: "B1" });
  const lesson = lessons.get("b1-phrasals-1");
  await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson) });
  const list = (await call("/course/library/phrasal-verbs")).data.entries;
  assert.equal(list.find((e) => e.entry === "give-up").senses.length, 2);
  const one = (await call("/course/entry/give-up")).data;
  assert.equal(one.senses.length, 2);
  assert.ok(one.senses.every((s) => s.state !== "new"));
  assert.ok(one.practice.length >= 6 && new Set(one.practice.map((a) => a.kind)).size >= 4);
  assert.ok((await call("/course/library/vocabulary")).data.entries.every((e) => e.type !== "pv"));
  assert.equal((await call("/course/entry/nope")).status, 404);
  close();
});

test("existing accounts: old progress, mistakes and XP survive the new tables, and a backup keeps both", async () => {
  const first = await boot({ level: "B1" });
  const old = practiceUnits[3].lessons[0];
  await first.call("/lesson", { lessonId: old.id, results: old.exercises.map((e, i) => ({ id: e.id, ok: i > 0 })) });
  // A database from before this version has none of the new tables.
  for (const t of ["concepts", "skill_days", "challenge_games", "challenge_runs"]) first.db.exec(`DROP TABLE ${t}`);
  const oldBackup = { users: first.db.prepare("SELECT * FROM users").all(), progress: first.db.prepare("SELECT * FROM progress").all(), activity: first.db.prepare("SELECT * FROM activity").all(), mistakes: first.db.prepare("SELECT * FROM mistakes").all(), sessions: first.db.prepare("SELECT * FROM sessions").all() };
  first.close();
  const db = openDb(":memory:");
  restoreDb(db, JSON.parse(JSON.stringify(oldBackup)));
  assert.equal(db.prepare("SELECT best FROM progress WHERE lesson_id = ?").get(old.id).best, 88);

  const user = db.prepare("SELECT id FROM users").get().id;
  db.prepare("INSERT INTO concepts VALUES (?, 'pv.give-up.habit', '{}', 5)").run(user);
  db.prepare("INSERT INTO skill_days VALUES (?, '2026-01-01', 'listening', 3, 4)").run(user);
  db.prepare("INSERT INTO challenge_runs (game_id, user_id, mode, correct, total, best_streak, by_category, finished_at) VALUES ('g', ?, 'classic', 7, 10, 4, '{}', 1)").run(user);
  const copy = openDb(":memory:");
  restoreDb(copy, JSON.parse(JSON.stringify(dumpDb(db))));
  for (const t of ["progress", "mistakes", "concepts", "skill_days", "challenge_runs"]) assert.deepEqual(copy.prepare(`SELECT * FROM ${t}`).all(), db.prepare(`SELECT * FROM ${t}`).all(), t);
});

test("home: level progress, skills with enough evidence and the original due count stay separate", async () => {
  const { call, close } = await boot({ level: "B1" });
  const before = (await call("/me")).data;
  assert.equal(before.course.due, 0);
  assert.deepEqual(before.course.skills, []);
  const lesson = lessons.get("b1-phrasals-1");
  await call("/course/lesson", { lessonId: lesson.id, answers: solve(lesson) });
  const me = (await call("/me")).data;
  assert.equal(me.course.level.level, "B1");
  assert.equal(me.course.level.done, 1);
  assert.ok(me.course.level.total > 10);
  assert.ok(me.course.states.recognised + me.course.states.usable === 3);
  assert.ok(me.course.skills.every((s) => s.total >= 5 && s.percent === 100));
  assert.equal(me.dueCount, 0);
  close();
});

test("speaking and writing: aiming at a concept records evidence only when it was used and confirmed", async () => {
  let asked = 0;
  const coach = {
    available: () => true, checkUse: async () => { asked += 1; return { correct: true, why: "Good tense." }; },
    review: async () => ({ strengths: [] }), reviewWriting: async () => ({ strengths: [] }),
  };
  const { call, db, close } = await boot({ level: "B1", coach });
  const base = { prompt: "Talk about a hobby.", seconds: 30, concept: "pv.give-up.habit" };
  const without = (await call("/speaking/feedback", { ...base, transcript: "I used to smoke a lot but now I am healthy and very happy" })).data.feedback.target;
  assert.deepEqual([without.used, without.checked, asked], [false, false, 0]);
  const spoken = (await call("/speaking/feedback", { ...base, transcript: "I gave up smoking two years ago and now I am healthy and happy" })).data.feedback.target;
  assert.deepEqual([spoken.used, spoken.correct, asked], [true, true, 1]);
  const written = (await call("/writing/feedback", { prompt: base.prompt, min: 10, concept: base.concept, text: "My uncle has given up coffee because he could not sleep at night, and now he sleeps very well." })).data.feedback.target;
  assert.equal(written.correct, true);
  const ev = JSON.parse(db.prepare("SELECT state FROM concepts WHERE concept_id = ?").get(base.concept).state);
  assert.deepEqual([ev.ev.produce, ev.ctx], [2, ["speaking", "writing"]]);
  const plain = (await call("/speaking/feedback", { prompt: base.prompt, transcript: "I gave up smoking two years ago and now I am healthy and happy", seconds: 20 })).data.feedback;
  assert.equal(plain.target, undefined, "without a target nothing changes");
  close();
});
