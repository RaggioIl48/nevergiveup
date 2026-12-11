import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";
import { dumpDb, restoreDb } from "../server/backup.js";
import { diagnostic } from "../content/index.js";
import { taskById } from "../content/placement/engine.js";

const LONG = "I think this is a good idea because people would walk more and the air would be cleaner, although some shops could lose customers who come by car every day.";
async function boot(coach = { available: () => false }) {
  const db = openDb(":memory:");
  const server = await new Promise((resolve) => { const s = createApp(db, { inviteCode: "secret", distDir: "none", coach }).listen(0, () => resolve(s)); s.unref(); });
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
const key = ({ id }) => {
  const t = taskById.get(id);
  return t.type === "reply" ? t.a : t.questions ? t.questions.map((q) => q.a) : t.type === "words" ? t.missing : t.type === "build" ? t.pieces : t.type === "repeat" ? t.script[0].text : t.type === "interview" ? { text: LONG, seconds: 20 } : LONG;
};
async function take(call, { fill = key, skip = [] } = {}) {
  let { data } = await call("/placement", { restart: true });
  const visited = [];
  while (!data.result) {
    visited.push(data.module.id);
    const body = skip.includes(data.module.section) ? { module: data.module.id, skip: true } : { module: data.module.id, answers: Object.fromEntries(data.tasks.map((t) => [t.id, fill(t)])) };
    ({ data } = await call(`/placement/${data.id}/part`, body));
  }
  return { data, visited };
}

test("level test: nine parts, a saved result and the learner's new level", async () => {
  const { call, db, close } = await boot();
  const { data, visited } = await take(call);
  assert.equal(visited.length, 9);
  assert.deepEqual([data.result.sections.reading.score, data.result.sections.listening.score], [6, 6]);
  assert.equal(data.result.provisional, true, "without the coach, writing and speaking are only half measured");
  assert.equal(data.result.waiting, false);
  const me = (await call("/me")).data;
  assert.equal(me.user.level, data.result.cefr);
  assert.equal(me.todayXp, 60);
  assert.ok(me.user.startIndex > 0);
  const list = (await call("/placement")).data;
  assert.equal(list.results.length, 1);
  assert.equal(list.open, null);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM placement_tests").get().n, 1);
  close();
});

test("level test: it can be left and continued, a part counts once, and it belongs to one learner", async () => {
  const { call, join, close } = await boot();
  const start = (await call("/placement", {})).data;
  assert.equal(start.module.id, "reading1");
  assert.ok(!/"a":|"missing"|"also"/.test(JSON.stringify(start)), "no answers in the response");
  const answers = Object.fromEntries(start.tasks.map((t) => [t.id, key(t)]));
  const second = (await call(`/placement/${start.id}/part`, { module: "reading1", answers })).data;
  assert.equal(second.module.id, "reading2");
  const repeated = (await call(`/placement/${start.id}/part`, { module: "reading1", answers: {} })).data;
  assert.deepEqual(repeated, second);
  assert.deepEqual((await call("/placement", {})).data, second, "coming back opens the same part with the same tasks");
  assert.equal((await call("/placement")).data.open.step, 2);
  assert.equal((await call(`/placement/${start.id}/part`, { module: "reading2", skip: true })).status, 400);
  assert.equal((await call(`/placement/${start.id}/part`, { module: "reading2", answers: [] })).status, 400);
  await join("Bo");
  assert.equal((await call(`/placement/${start.id}/part`, { module: "reading2", answers: {} })).status, 404);
  assert.equal((await call(`/placement/${start.id}/review`, {})).status, 404);
  assert.equal((await call("/placement")).data.open, null);
  close();
});

test("level test: without sound or microphone, those sections are left out and the result says so", async () => {
  const { call, close } = await boot();
  const { data, visited } = await take(call, { skip: ["listening", "speaking"] });
  assert.deepEqual(visited, ["reading1", "reading2", "listening1", "writing1", "writing2", "writing3", "speaking1"]);
  assert.equal(data.result.sections.listening, null);
  assert.equal(data.result.sections.speaking, null);
  assert.equal(data.result.provisional, true);
  close();
});

test("level test: the coach's reading completes the score, and a failure can be tried again", async () => {
  let broken = true;
  const seen = [];
  const coach = {
    available: () => true,
    review: async (x) => { seen.push(x); return { level: "B1", strengths: ["Clear."], grammatical_errors: [{ said: "people is", better: "people are", why: "Plural.", type: "grammar" }] }; },
    reviewWriting: async () => { if (broken) throw new Error("busy"); return { level: "B1", strengths: [], fixes: [] }; },
  };
  const { call, close } = await boot(coach);
  const { data } = await take(call);
  assert.equal(data.result.waiting, true);
  const half = (await call(`/placement/${data.id}/review`, {})).data.result;
  assert.equal(half.waiting, true);
  assert.deepEqual(half.sections.writing.missing, ["writing2", "writing3"]);
  assert.equal(half.sections.speaking.missing, undefined);
  assert.equal(half.feedback.speaking2.fixes[0].better, "people are");
  assert.ok(seen[0].transcript.split(" ").length > 60 && seen[0].seconds === 80, "the whole interview is one sample");
  broken = false;
  const whole = (await call(`/placement/${data.id}/review`, {})).data.result;
  assert.deepEqual([whole.waiting, whole.provisional], [false, false]);
  assert.equal(seen.length, 1, "what was already read is not sent again");
  assert.ok(whole.sections.writing.score < 5, "perfect sentences do not hide B1 texts");
  assert.equal((await call("/me")).data.user.level, whole.cefr);
  close();
});

test("level test: an empty page is A1, and an interview without speech is not evidence", async () => {
  const coach = { available: () => true, review: async () => assert.fail("nothing to read"), reviewWriting: async () => assert.fail("nothing to read") };
  const { call, close } = await boot(coach);
  const { data } = await take(call, { fill: (t) => (["email", "discussion", "interview"].includes(t.type) ? null : key(t)) });
  assert.equal(data.result.waiting, false);
  assert.equal(data.result.sections.writing.missing, undefined);
  assert.ok(data.result.sections.writing.score <= 3);
  assert.deepEqual(data.result.sections.speaking.missing, ["speaking2"]);
  close();
});

test("level test: a second test brings other questions, old results stay, and backups keep everything", async () => {
  const { call, db, close } = await boot();
  await take(call);
  await take(call, { fill: () => null });
  const { results } = (await call("/placement")).data;
  assert.equal(results.length, 2);
  assert.equal(results[0].cefr, "A1");
  const [a, b] = db.prepare("SELECT state FROM placement_tests ORDER BY rowid").all().map((r) => JSON.parse(r.state).modules.reading1);
  assert.ok(b.every((id) => !a.includes(id)));
  const dump = JSON.parse(JSON.stringify(dumpDb(db)));
  const copy = openDb(":memory:");
  restoreDb(copy, dump);
  assert.deepEqual(JSON.parse(JSON.stringify(dumpDb(copy))), dump);
  delete dump.placement_tests;
  restoreDb(openDb(":memory:"), dump);
  close();
});

test("level test: an almost empty test does not lower a level or give XP, and XP comes once a day", async () => {
  const { call, close } = await boot();
  await take(call);
  const before = (await call("/me")).data;
  const { data } = await take(call, { fill: () => null });
  assert.equal(data.result.cefr, "A1");
  assert.equal(data.result.counted, false);
  await take(call);
  const after = (await call("/me")).data;
  assert.deepEqual([after.user.level, after.todayXp], [before.user.level, before.todayXp]);
  // The quick check gives a provisional level, so it does not replace the one of the full test either.
  await call("/diagnostic", { results: diagnostic.slice(0, 10).map(({ id }) => ({ id, ok: false })) });
  assert.equal((await call("/me")).data.user.level, before.user.level);
  close();
});

test("level test: a reply without a level is a failure, not a result, and odd values do not break an answer", async () => {
  const coach = { available: () => true, review: async () => ({}), reviewWriting: async () => ({}) };
  const { call, close } = await boot(coach);
  const { data } = await take(call, { fill: (t) => (t.type === "interview" ? { text: LONG, seconds: { toString: 1, valueOf: 1 } } : key(t)) });
  const { result } = (await call(`/placement/${data.id}/review`, {})).data;
  assert.equal(result.waiting, true);
  assert.deepEqual(result.sections.writing.missing, ["writing2", "writing3"]);
  close();
});

test("level test: an empty first test leaves the learner without a level, and later real ones keep their place", async () => {
  const { call, close } = await boot();
  await take(call, { fill: () => null });
  assert.deepEqual([(await call("/me")).data.user.level, (await call("/me")).data.todayXp], [null, 0]);
  const { data } = await take(call);
  assert.equal((await call("/me")).data.todayXp, 60);
  for (let i = 0; i < 7; i += 1) await take(call, { fill: () => null });
  const { results } = (await call("/placement")).data;
  assert.ok(results.some((r) => r.id === data.id));
  assert.equal(results.length, 2);
  close();
});
