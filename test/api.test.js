import test from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";
import { units, diagnostic } from "../content/index.js";

async function boot(options = {}) {
  const db = openDb(":memory:");
  const app = createApp(db, { inviteCode: "secret", distDir: "none", ...options });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); s.unref(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  let cookie = "";
  const call = async (path, body, method, headers = {}) => {
    const res = await fetch(base + path, {
      method: method || (body ? "POST" : "GET"),
      headers: { "content-type": "application/json", cookie, ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, data: await res.json() };
  };
  return { db, call, close: () => { server.closeAllConnections(); server.close(); } };
}

test("registration needs the invite code and rejects duplicates", async () => {
  const { call, close } = await boot();
  assert.equal((await call("/api/register", { name: "Ana", password: "abcdef", invite: "nope" })).status, 403);
  assert.equal((await call("/api/me")).status, 401);
  assert.equal((await call("/api/register", { name: "Ana", password: "abcdef", invite: "secret" })).status, 201);
  assert.equal((await call("/api/register", { name: "ana", password: "abcdef", invite: "secret" })).status, 409);
  assert.equal((await call("/api/register", { name: "Bo", password: "123", invite: "secret" })).status, 400);
  close();
});

test("login, lesson flow, unlock, xp and leaderboard", async () => {
  const { call, close } = await boot();
  await call("/api/register", { name: "Ana", password: "abcdef", invite: "secret" });
  assert.equal((await call("/api/login", { name: "Ana", password: "bad" })).status, 401);
  const lesson = units[0].lessons[0];
  const perfect = lesson.exercises.map((e) => ({ id: e.id, ok: true }));
  const locked = units[0].lessons[1];
  assert.equal((await call("/api/lesson", { lessonId: locked.id, results: locked.exercises.map((e) => ({ id: e.id, ok: true })) })).status, 403);
  assert.equal((await call("/api/lesson", { lessonId: lesson.id, results: perfect.slice(1) })).status, 400);
  const done = await call("/api/lesson", { lessonId: lesson.id, results: perfect });
  assert.equal(done.status, 200);
  assert.equal(done.data.score, 100);
  assert.equal(done.data.gained, 26);
  assert.equal(done.data.streak, 1);
  const again = await call("/api/lesson", { lessonId: lesson.id, results: perfect });
  assert.equal(again.data.gained, 8);
  assert.equal((await call("/api/lesson", { lessonId: locked.id, results: locked.exercises.map((e) => ({ id: e.id, ok: true })) })).status, 200);
  const board = await call("/api/leaderboard");
  assert.equal(board.data.rows[0].name, "Ana");
  assert.ok(board.data.rows[0].you);
  close();
});

test("mistakes feed spaced review and diagnostic places the level", async () => {
  const { call, close } = await boot();
  await call("/api/register", { name: "Eva", password: "abcdef", invite: "secret" });
  const lesson = units[0].lessons[0];
  const results = lesson.exercises.map((e, i) => ({ id: e.id, ok: i !== 0 }));
  await call("/api/lesson", { lessonId: lesson.id, results });
  assert.equal((await call("/api/review")).data.ids.length, 0);
  const diag = await call("/api/diagnostic", { results: diagnostic.slice(0, 20).map((d) => ({ id: d.id, ok: d.lvl <= 3 })) });
  assert.equal(diag.status, 200);
  assert.ok(["B1+", "B2"].includes(diag.data.level), diag.data.level);
  const me = await call("/api/me");
  assert.equal(me.data.user.level, diag.data.level);
  close();
});

test("shadowing: completion, repeat xp and validation", async () => {
  const { shadowingItems } = await import("../content/shadowing.js");
  const { call, close } = await boot();
  await call("/api/register", { name: "Ana", password: "abcdef", invite: "secret" });
  const before = (await call("/api/me")).data.xp;
  const itemId = shadowingItems[0].id;
  const first = await call("/api/shadowing", { itemId, rating: 3 });
  assert.equal(first.status, 200);
  assert.equal(first.data.gained, 15);
  assert.equal(first.data.plays, 1);
  const again = await call("/api/shadowing", { itemId, rating: 2 });
  assert.equal(again.data.gained, 5);
  assert.equal(again.data.plays, 2);
  assert.deepEqual((await call("/api/shadowing")).data.done[itemId], { rating: 2, plays: 2 });
  assert.equal((await call("/api/shadowing", { itemId: "nope", rating: 3 })).status, 400);
  assert.equal((await call("/api/shadowing", { itemId, rating: 4 })).status, 400);
  assert.equal((await call("/api/me")).data.xp, before + 20);
  close();
});

test("an admin recovery code lets a user set a new password", async () => {
  const { call, close } = await boot({ adminKey: "admin-key-123" });
  const admin = { "x-admin-key": "admin-key-123" };
  await call("/api/register", { name: "Villa", password: "old-pass", invite: "secret" });
  assert.equal((await call("/api/admin/reset-code", { name: "Villa" }, "POST", { "x-admin-key": "wrong" })).status, 403);
  assert.equal((await call("/api/admin/users", null, "GET")).status, 403);
  assert.deepEqual((await call("/api/admin/users", null, "GET", admin)).data.users.map((u) => u.name), ["Villa"]);
  assert.equal((await call("/api/admin/reset-code", { name: "nobody" }, "POST", admin)).status, 404);
  const issued = await call("/api/admin/reset-code", { name: "villa" }, "POST", admin);
  assert.equal(issued.status, 200);
  assert.match(issued.data.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal((await call("/api/password/reset", { name: "Villa", code: "AAAA-AAAA", password: "new-pass" })).status, 400);
  assert.equal((await call("/api/password/reset", { name: "Villa", code: issued.data.code, password: "123" })).status, 400);
  const reset = await call("/api/password/reset", { name: "Villa", code: issued.data.code.toLowerCase().replace("-", " "), password: "new-pass" });
  assert.equal(reset.status, 200);
  assert.equal((await call("/api/me")).status, 200);
  assert.equal((await call("/api/login", { name: "Villa", password: "old-pass" })).status, 401);
  assert.equal((await call("/api/login", { name: "Villa", password: "new-pass" })).status, 200);
  assert.equal((await call("/api/password/reset", { name: "Villa", code: issued.data.code, password: "other-pass" })).status, 400);
  close();
});

test("a password reset signs out the old sessions", async () => {
  const { db, call, close } = await boot({ adminKey: "admin-key-123" });
  await call("/api/register", { name: "Villa", password: "old-pass", invite: "secret" });
  const { code } = (await call("/api/admin/reset-code", { name: "Villa" }, "POST", { "x-admin-key": "admin-key-123" })).data;
  await call("/api/password/reset", { name: "Villa", code, password: "new-pass" });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n, 1);
  close();
});

test("an expired recovery code is refused", async () => {
  const { db, call, close } = await boot({ adminKey: "admin-key-123" });
  await call("/api/register", { name: "Villa", password: "old-pass", invite: "secret" });
  const { code } = (await call("/api/admin/reset-code", { name: "Villa" }, "POST", { "x-admin-key": "admin-key-123" })).data;
  db.prepare("UPDATE password_resets SET expires_at = 0").run();
  assert.equal((await call("/api/password/reset", { name: "Villa", code, password: "new-pass" })).status, 400);
  close();
});

test("admin tools are off when no admin key is configured", async () => {
  const { call, close } = await boot();
  await call("/api/register", { name: "Villa", password: "old-pass", invite: "secret" });
  assert.equal((await call("/api/admin/reset-code", { name: "Villa" }, "POST", { "x-admin-key": "" })).status, 403);
  assert.equal((await call("/api/admin/users", null, "GET", { "x-admin-key": "undefined" })).status, 403);
  close();
});

test("the owner is not locked out by many correct admin requests", async () => {
  const { call, close } = await boot({ adminKey: "admin-key-123" });
  for (let i = 0; i < 40; i += 1) assert.equal((await call("/api/admin/users", null, "GET", { "x-admin-key": "admin-key-123" })).status, 200);
  close();
});

test("a recovery code that is not text is refused", async () => {
  const { call, close } = await boot({ adminKey: "admin-key-123" });
  await call("/api/register", { name: "Villa", password: "old-pass", invite: "secret" });
  const { code } = (await call("/api/admin/reset-code", { name: "Villa" }, "POST", { "x-admin-key": "admin-key-123" })).data;
  assert.equal((await call("/api/password/reset", { name: "Villa", code: [code], password: "new-pass" })).status, 400);
  close();
});

test("guessing the admin key is blocked after ten wrong tries", async () => {
  const { call, close } = await boot({ adminKey: "admin-key-123" });
  for (let i = 0; i < 10; i += 1) assert.equal((await call("/api/admin/users", null, "GET", { "x-admin-key": `guess-${i}` })).status, 403);
  assert.equal((await call("/api/admin/users", null, "GET", { "x-admin-key": "guess-x" })).status, 429);
  close();
});
