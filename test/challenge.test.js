import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";
import { CATEGORIES, bankFor, pickQuestions } from "../content/challenge.js";
import { grade } from "../content/grade.js";

async function boot() {
  const db = openDb(":memory:");
  const app = createApp(db, { inviteCode: "secret", distDir: "none", coach: { available: () => false } });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); s.unref(); });
  let cookie = "";
  const call = async (path, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", cookie }, body: body ? JSON.stringify(body) : undefined });
    if (res.headers.get("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return { status: res.status, data: await res.json() };
  };
  const login = (name) => { cookie = ""; return call("/register", { name, password: "abcdef", invite: "secret" }); };
  await login("Ana");
  return { db, call, login, close: () => { server.closeAllConnections(); server.close(); } };
}
const right = (a) => (typeof a.a === "number" ? a.a : a.a[0]);
const wrong = (a) => (typeof a.a === "number" ? a.a + 1 : "nonsense");

test("challenge bank: ten categories of validated questions that can be answered quickly and explained", () => {
  assert.equal(CATEGORIES.length, 10);
  for (const c of CATEGORIES) {
    const list = bankFor(c.id);
    assert.ok(list.length >= 10, `${c.id}: ${list.length}`);
    for (const q of list) assert.ok(q.why && q.level >= 1 && q.level <= 6 && grade(q, right(q)), q.id);
  }
});

test("challenge: rounds get harder, do not repeat a question and leave out the recent ones", () => {
  const seen = pickQuestions({ mode: "ladder", category: "mixed", level: 3 });
  assert.equal(new Set(seen.map((q) => q.id)).size, seen.length);
  assert.deepEqual(seen.map((q) => q.level), seen.map((q) => q.level).toSorted((a, b) => a - b));
  assert.ok(seen[0].level === 1 && seen.at(-1).level >= 5);
  const next = pickQuestions({ mode: "classic", category: "phrasal-verbs", level: 3, avoid: seen.map((q) => q.id) });
  assert.equal(next.length, 10);
  assert.ok(next.every((q) => q.category === "phrasal-verbs" && !seen.some((s) => s.id === q.id)));
  const failed = bankFor("grammar")[5];
  assert.ok(pickQuestions({ mode: "classic", category: "grammar", level: 3, failed: [failed.id] }).some((q) => q.id === failed.id), "a failed question returns");
});

test("challenge: the server scores a round once, keeps streaks and category stats, and failures go to review", async () => {
  const { call, db, login, close } = await boot();
  const game = (await call("/challenge", { mode: "classic", category: "grammar" })).data;
  assert.equal(game.items.length, 10);
  const answers = game.items.map((q, i) => ({ id: q.id, response: i === 4 ? wrong(q) : right(q) }));
  assert.equal((await call(`/challenge/${game.id}`, { answers: [...answers].reverse() })).status, 400, "answers follow the round");
  const done = (await call(`/challenge/${game.id}`, { answers })).data;
  assert.deepEqual([done.correct, done.total, done.bestStreak], [9, 10, 5]);
  assert.ok(done.gained > 0);
  assert.equal((await call(`/challenge/${game.id}`, { answers })).status, 409, "no second score");
  const stats = (await call("/challenge")).data;
  assert.equal(stats.games, 1);
  assert.deepEqual(stats.categories.find((c) => c.id === "grammar").played, 10);
  assert.equal(stats.categories.find((c) => c.id === "grammar").correct, 9);
  assert.ok(db.prepare("SELECT (SELECT COUNT(*) FROM mistakes) + (SELECT COUNT(*) FROM concepts) AS n").get().n >= 1);
  // The same round is ready to be played by someone else: that is what a game between friends will use.
  await login("Bo");
  assert.equal((await call(`/challenge/${game.id}`, { answers })).data.correct, 9);
  assert.equal((await call("/challenge", { mode: "nope" })).status, 400);
  assert.equal((await call("/challenge", { mode: "classic", category: "nope" })).status, 400);
  close();
});

test("challenge: a ladder stops counting at the third mistake and a time round may end early", async () => {
  const { call, close } = await boot();
  const ladder = (await call("/challenge", { mode: "ladder", category: "mixed" })).data;
  assert.equal(ladder.lives, 3);
  const done = (await call(`/challenge/${ladder.id}`, { answers: ladder.items.map((q, i) => ({ id: q.id, response: i < 3 ? wrong(q) : right(q) })) })).data;
  assert.deepEqual([done.correct, done.total], [0, 3]);
  const timed = (await call("/challenge", { mode: "time", category: "mixed" })).data;
  assert.equal(timed.seconds, 60);
  assert.equal((await call(`/challenge/${timed.id}`, { answers: timed.items.slice(0, 4).map((q) => ({ id: q.id, response: right(q) })) })).data.correct, 4);
  close();
});
