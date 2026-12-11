import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";
import { dumpDb, restoreDb } from "../server/backup.js";
import { pickRound, levelProgress } from "../content/digital/rounds.js";
import { bank, digitalIndex } from "../content/digital/bank.js";
import { CATEGORIES, pointsFor } from "../content/digital/categories.js";
import { pickQuestions } from "../content/challenge.js";
import { answer } from "../content/course/mastery.js";

async function boot(db = openDb(":memory:")) {
  const app = createApp(db, { inviteCode: "secret", distDir: "none", coach: { available: () => false } });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); s.unref(); });
  let cookie = "";
  const call = async (path, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    if (res.headers.get("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return { status: res.status, data: await res.json() };
  };
  const join = (name) => { cookie = ""; return call("/register", { name, password: "abcdef", invite: "secret" }); };
  await join("Ana");
  return { db, call, join, close: () => { server.closeAllConnections(); server.close(); } };
}
const right = (q) => (q.kind === "match" ? 0 : q.a);
const reply = (items, missed = []) => items.map((q, i) => ({ id: q.id, response: missed.includes(i) ? right(q) + 1 : right(q) }));
const seen = (ids, ok = 1, at = 1) => new Map(ids.map((id) => [id, { seen: 1, correct: ok, last_ok: ok, last_at: at }]));

test("digital rounds: the right size, no repeats, harder as they go, and near the learner's level", () => {
  const classic = pickRound({ mode: "classic", level: 3 });
  assert.equal(classic.length, 10);
  assert.equal(new Set(classic.map((q) => q.id)).size, 10);
  assert.deepEqual(classic.map((q) => q.level), classic.map((q) => q.level).toSorted((a, b) => a - b));
  assert.ok(classic.every((q) => Math.abs(q.level - 3) <= 1));
  assert.ok(new Set(classic.map((q) => q.category)).size >= 6, "a mixed round visits most categories");
  const ladder = pickRound({ mode: "ladder", level: 1 });
  for (let l = 1; l <= 6; l += 1) assert.equal(ladder.filter((q) => q.level === l).length, 5);
  assert.ok(pickRound({ mode: "time", level: 2 }).every((q) => q.kind === "choice"), "nothing long while the clock runs");
  for (const c of CATEGORIES) for (const level of [1, 6]) {
    const own = pickRound({ mode: "classic", category: c.id, level });
    assert.equal(own.length, 10);
    assert.ok(own.every((q) => q.category === c.id));
  }
});

test("digital rounds: new questions first, missed ones come back, and the daily round is the same for everyone", () => {
  const ai3 = bank.filter((q) => q.category === "ai" && q.level === 3).map((q) => q.id);
  const history = seen(ai3.slice(0, 8));
  history.set(ai3[0], { seen: 1, correct: 0, last_ok: 0, last_at: 5 });
  const round = pickRound({ mode: "classic", category: "ai", level: 3, history });
  assert.ok(round.some((q) => q.id === ai3[0]), "a missed question returns");
  assert.ok(round.filter((q) => q.id !== ai3[0]).every((q) => !history.has(q.id)), "the rest are new");
  assert.deepEqual(pickRound({ mode: "mistakes", level: 3, history }).map((q) => q.id), [ai3[0]]);
  const ids = (day) => pickRound({ mode: "daily", level: 3, day }).map((q) => q.id);
  assert.deepEqual(ids("2026-12-11"), ids("2026-12-11"));
  assert.notDeepEqual(ids("2026-12-11"), ids("2026-12-12"));
  assert.equal(new Set(pickRound({ mode: "daily", level: 3, day: "x" }).map((q) => q.category)).size, 8);
});

test("digital level: starts at the learner's level and climbs only with enough right answers", () => {
  const b1 = bank.filter((q) => q.level === 3).map((q) => q.id);
  assert.equal(levelProgress(new Map(), 3).name, "B1");
  assert.equal(levelProgress(seen(b1.slice(0, 11)), 3).name, "B1");
  assert.equal(levelProgress(seen(b1.slice(0, 12)), 3).name, "B2");
  const half = new Map([...seen(b1.slice(0, 8)), ...seen(b1.slice(8, 16), 0)]);
  assert.equal(levelProgress(half, 3).name, "B1", "half right is not enough");
  assert.equal(levelProgress(seen(b1.slice(0, 12)), 1).name, "A1", "an easier level is not skipped for a harder one");
});

test("digital challenge: the server counts points, history, level and statistics once", async () => {
  const { call, join, db, close } = await boot();
  const game = (await call("/challenge", { mode: "classic", category: "cybersecurity" })).data;
  assert.equal(game.items.length, 10);
  assert.ok(game.items.every((q) => q.why && q.words[0].es && q.words[0].example && q.ask && q.topicName));
  const answers = reply(game.items, [3]);
  assert.equal((await call(`/challenge/${game.id}`, { answers: answers.toReversed() })).status, 400);
  const done = (await call(`/challenge/${game.id}`, { answers })).data;
  let streak = 0;
  const points = game.items.reduce((n, q, i) => { streak = i === 3 ? 0 : streak + 1; return n + (i === 3 ? 0 : pointsFor(q, streak)); }, 0);
  assert.deepEqual([done.correct, done.total, done.bestStreak, done.points], [9, 10, 6, points]);
  assert.equal((await call(`/challenge/${game.id}`, { answers })).status, 409);
  const { digital, games } = (await call("/challenge")).data;
  assert.equal(games, 0, "rounds made from the lessons keep their own numbers");
  assert.deepEqual([digital.rounds, digital.points, digital.missed, digital.best.classic], [1, points, 1, points]);
  const c = digital.categories.find((x) => x.id === "cybersecurity");
  assert.deepEqual([c.seen, c.right, c.correct, c.answered, c.total], [10, 9, 9, 10, 78]);
  // Another learner sees nothing of this, and can play the same round.
  await join("Bo");
  assert.equal((await call("/challenge")).data.digital.rounds, 0);
  assert.equal((await call(`/challenge/${game.id}`, { answers })).data.points, points);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM challenge_questions").get().n, 20);
  assert.equal((await call("/challenge", { mode: "nope", category: "ai" })).status, 400);
  assert.equal((await call("/challenge", { mode: "mistakes", category: "ai" })).status, 400, "nothing missed yet");
  close();
});

test("digital challenge: a missed question teaches a word that reaches the Daily Review, and known words keep their progress", async () => {
  const { call, db, close } = await boot();
  const game = (await call("/challenge", { mode: "classic", category: "ai" })).data;
  const done = (await call(`/challenge/${game.id}`, { answers: reply(game.items, [0, 1, 2]) })).data;
  assert.ok(done.words.length >= 1 && done.words.length <= 3);
  const word = done.words[0].id;
  const due = db.prepare("SELECT due_at FROM concepts WHERE concept_id = ?").get(word).due_at;
  assert.ok(due > Date.now(), "not the same day");
  db.prepare("UPDATE concepts SET state = json_set(state, '$.due', 1), due_at = 1").run();
  const review = (await call("/course/review")).data;
  assert.ok(review.items.some((a) => a.concept === word));
  const after = (await call("/course/review", { answers: review.items.map((a) => ({ id: a.id, response: typeof a.a === "number" ? a.a : a.a[0] })) })).data;
  assert.equal(after.correct, review.items.length);
  assert.equal(after.concepts.find((c) => c.id === word).state, "recognised");
  // A word the learner asked for is added once, and never goes back to the start.
  const strong = JSON.stringify(["recall", "apply"].reduce((s, rung) => answer(s, { ok: true, rung, ctx: rung }), null));
  db.prepare("UPDATE concepts SET state = ? WHERE concept_id = ?").run(strong, word);
  assert.equal((await call("/challenge/word", { id: word })).data.added, false);
  assert.equal(db.prepare("SELECT state FROM concepts WHERE concept_id = ?").get(word).state, strong);
  const fresh = ["dw.juxtapose", "dw.circumvent"].find((id) => id !== word);
  assert.equal((await call("/challenge/word", { id: fresh })).data.added, true);
  for (const id of ["dw.nope", "pv.take-off.remove", null]) assert.equal((await call("/challenge/word", { id })).status, 400);
  // The word has its place in the library, its card and its task for Speaking and Writing.
  const entry = (await call("/course/library/vocabulary")).data.entries.find((e) => e.entry === fresh);
  assert.ok(entry.digital && entry.senses[0].state === "learning");
  const card = (await call(`/course/entry/${fresh}`)).data;
  assert.ok(card.practice.length >= 4 && card.produce[0].target && card.senses[0].examples.length === 2);
  assert.equal((await call(`/course/task/${fresh}`)).status, 200);
  assert.equal((await call("/course/produce", { id: `${fresh}#produce`, text: "I never use that word in my texts" })).data.used, false);
  close();
});

test("digital challenge: missed questions wait in the history until they are answered well", async () => {
  const { call, close } = await boot();
  const game = (await call("/challenge", { mode: "classic", category: "media" })).data;
  await call(`/challenge/${game.id}`, { answers: reply(game.items, [1, 4]) });
  const missed = (await call("/challenge/mistakes")).data.items;
  assert.deepEqual(missed.map((q) => q.id).sort(), [game.items[1].id, game.items[4].id].sort());
  const again = (await call("/challenge", { mode: "mistakes", category: "digital" })).data;
  assert.equal(again.items.length, 2);
  await call(`/challenge/${again.id}`, { answers: reply(again.items) });
  assert.equal((await call("/challenge/mistakes")).data.items.length, 0);
  close();
});

test("digital challenge: one daily round a day, with a streak of days and for its owner only", async () => {
  const { call, join, db, close } = await boot();
  const daily = (await call("/challenge", { mode: "daily", category: "digital" })).data;
  assert.equal(daily.items.length, 8);
  assert.deepEqual((await call("/challenge", { mode: "daily", category: "digital" })).data.items.map((q) => q.id), daily.items.map((q) => q.id), "leaving and coming back does not change it");
  const done = (await call(`/challenge/${daily.id}`, { answers: reply(daily.items) })).data;
  assert.equal(done.gained, 26);
  assert.equal((await call("/challenge", { mode: "daily", category: "digital" })).status, 409);
  const { user_id: ana, game_id: today } = db.prepare("SELECT * FROM challenge_runs").get();
  const yesterday = new Date(Date.parse(`${today.split(":")[1]}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  db.prepare("INSERT INTO challenge_runs SELECT ?, user_id, mode, correct, total, best_streak, by_category, finished_at FROM challenge_runs").run(`daily:${yesterday}:${ana}`);
  db.prepare("INSERT INTO challenge_points VALUES (?, ?, 100)").run(`daily:${yesterday}:${ana}`, ana);
  const stats = (await call("/challenge")).data.digital.daily;
  assert.deepEqual([stats.done, stats.correct, stats.total, stats.streak], [true, 8, 8, 2]);
  await join("Bo");
  assert.equal((await call(`/challenge/${daily.id}`, { answers: reply(daily.items) })).status, 404);
  close();
});

test("digital challenge: backups keep the new tables, older backups still load, and earlier progress stays", async () => {
  const { call, db, close } = await boot();
  const old = (await call("/challenge", { mode: "classic", category: "grammar" })).data;
  await call(`/challenge/${old.id}`, { answers: old.items.map((q) => ({ id: q.id, response: typeof q.a === "number" ? q.a : q.a[0] })) });
  const before = dumpDb(db);
  delete before.challenge_questions;
  delete before.challenge_points;
  close();

  // A backup written before this version.
  const next = openDb(":memory:");
  restoreDb(next, JSON.parse(JSON.stringify(before)));
  for (const t of Object.keys(before)) assert.deepEqual(next.prepare(`SELECT * FROM ${t}`).all(), before[t], t);
  const b = await boot(next);
  await b.call("/login", { name: "Ana", password: "abcdef" });
  const stats = (await b.call("/challenge")).data;
  assert.equal(stats.games, 1);
  assert.equal(stats.categories.find((c) => c.id === "grammar").correct, 10);
  const game = (await b.call("/challenge", { mode: "classic", category: "social" })).data;
  await b.call(`/challenge/${game.id}`, { answers: reply(game.items, [0]) });
  assert.equal((await b.call("/challenge")).data.games, 1);

  const full = dumpDb(next);
  assert.equal(full.challenge_questions.length, 10);
  const third = openDb(":memory:");
  restoreDb(third, JSON.parse(JSON.stringify(full)));
  assert.deepEqual(dumpDb(third), full);
  // The version before this one knows none of the new tables; every table it does know has the columns it expects.
  assert.deepEqual(Object.keys(full.challenge_runs[0]), ["game_id", "user_id", "mode", "correct", "total", "best_streak", "by_category", "finished_at"]);
  b.close();
});

test("rounds made from the lessons still work next to the new ones", () => {
  const round = pickQuestions({ mode: "classic", category: "idioms", level: 4 });
  assert.equal(round.length, 10);
  assert.ok(round.every((q) => !digitalIndex.has(q.id)));
});
