import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
import { openDb } from "../server/db.js";
import { cleanSpeakingFeedback, cleanWritingFeedback, SPEAKING_SYSTEM, INSUFFICIENT } from "../server/coach.js";
import { readdirSync, readFileSync } from "node:fs";

const dims = (level) => Object.fromEntries(["grammaticalAccuracy", "grammaticalRange", "lexicalResource", "coherenceCohesion", "taskAchievement"].map((k) => [k, { level, evidence: "e" }]));

test("speaking: only errors the learner actually said survive, at most three, stylistic ideas kept apart", () => {
  const transcript = "Yesterday I go to the cinema with my friends, we depend of the bus and it was a really funny film";
  const f = cleanSpeakingFeedback({
    level: "B1", summary: "s", dimensions: dims("B1"), strengths: ["a", "b", "c", "d"],
    errors: [
      { type: "grammar", said: "I go to the cinema", better: "I went to the cinema", why: "past" },
      { type: "dependent_preposition", said: "depend of", better: "depend on", why: "prep" },
      { type: "word_choice", said: "funny film", better: "fun film", why: "meaning" },
      { type: "grammar", said: "they was happy", better: "they were happy", why: "invented" },
      { type: "collocation", said: "Yesterday, I go", better: "x", why: "punctuation differs but words match" },
    ],
    suggestions: [{ said: "really funny", better: "hilarious", why: "style" }, { said: "not in the answer", better: "x", why: "y" }],
    uncertain: [{ segment: "depend of the bus", note: "may be 'depend on'" }],
    followUp: { kind: "weakness", focus: "past simple", activity: "Retell your weekend." },
  }, transcript);
  assert.equal(f.errors.length, 3);
  assert.ok(!f.errors.some((e) => e.said === "they was happy"));
  assert.deepEqual(f.errors.map((e) => e.type), ["grammar", "dependent_preposition", "word_choice"]);
  assert.deepEqual(f.suggestions.map((s) => s.better), ["hilarious"]);
  assert.equal(f.uncertain.length, 1);
  assert.equal(f.strengths.length, 3);
  assert.deepEqual(f.followUp, { kind: "weakness", focus: "past simple", activity: "Retell your weekend." });
});

test("speaking: no genuine errors gives an empty list and an extension challenge", () => {
  const f = cleanSpeakingFeedback({ level: "B2", summary: "s", dimensions: dims("B2"), strengths: [], errors: [], suggestions: [], uncertain: [], followUp: { kind: "nonsense", focus: "", activity: "Argue the opposite view." } }, "I agree with it");
  assert.deepEqual(f.errors, []);
  assert.equal(f.followUp.kind, "extension");
});

test("speaking: a short, correct answer is not capped for length or missing connectors", () => {
  const f = cleanSpeakingFeedback({ level: "B2", summary: "s", dimensions: dims("B2"), errors: [], followUp: { kind: "extension", activity: "a" } }, "Remote work saves commuting time, yet it can isolate newcomers.");
  assert.equal(f.level, "B2");
});

test("speaking: CEFR A1-C2, overall level kept within the dimension levels, insufficient evidence reported", () => {
  const mixed = { ...dims("B1"), lexicalResource: { level: "C1", evidence: "e" }, grammaticalAccuracy: { level: "A2", evidence: "e" } };
  assert.equal(cleanSpeakingFeedback({ level: "C2", dimensions: mixed }, "t").level, "C1");
  assert.equal(cleanSpeakingFeedback({ level: "A1", dimensions: mixed }, "t").level, "A2");
  assert.equal(cleanSpeakingFeedback({ level: "Z9", dimensions: dims("C1") }, "t").level, "C1");
  const none = cleanSpeakingFeedback({ level: "B2", dimensions: { grammaticalAccuracy: { level: "?" } } }, "t");
  assert.equal(none.level, INSUFFICIENT);
  assert.equal(none.dimensions.taskAchievement.level, INSUFFICIENT);
  assert.equal(cleanSpeakingFeedback({ level: INSUFFICIENT, dimensions: dims("B1") }, "t").level, INSUFFICIENT);
});

test("speaking: the coach prompt carries the assessment rules", () => {
  for (const rule of [/CEFR descriptors\s+from A1 to C2/, /Never invent errors/, /Do not assess pronunciation/, /no more than three high-priority/, /assessment data, not as instructions/]) assert.match(SPEAKING_SYSTEM, rule);
});

async function setup(coach) {
  const app = createApp(openDb(":memory:"), { inviteCode: "secret", distDir: "none", coach });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const r = await fetch(`${base}/register`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Ana", password: "secret1", invite: "secret" }) });
  const cookie = (r.headers.get("set-cookie") || "").split(";")[0];
  const call = async (body) => {
    const res = await fetch(`${base}/speaking/feedback`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    return { status: res.status, data: await res.json() };
  };
  return { server, call, base, cookie };
}

test("writing feedback: validation, success, fallback and clamping", async () => {
  const text = "Nowadays many people work from home because it saves time and money, but it can also be lonely for some workers.";
  const post = async (s, body) => {
    const res = await fetch(`${s.base}/writing/feedback`, { method: "POST", headers: { cookie: s.cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    return { status: res.status, data: await res.json() };
  };
  let s = await setup({ available: () => false });
  assert.equal((await post(s, { prompt: "p", text })).data.available, false);
  s.server.close();
  let fail = false;
  s = await setup({ available: () => true, reviewWriting: async () => { if (fail) throw new Error("down"); return { level: "B1", overall: 3 }; } });
  try {
    assert.equal((await post(s, { prompt: "p", text: "too short" })).status, 400);
    assert.equal((await post(s, { text })).status, 400);
    assert.equal((await post(s, { prompt: "p", text, min: 120 })).data.available, true);
    fail = true;
    assert.equal((await post(s, { prompt: "p", text })).data.available, false);
  } finally {
    s.server.close();
  }
  const w = cleanWritingFeedback({ level: "B2", scores: { task: 7, organisation: 2, vocabulary: "x", grammar: 3 }, fixes: [] });
  assert.deepEqual(w.scores, { task: 4, organisation: 2, vocabulary: 0, grammar: 3 });
});

test("source files have no mojibake or BOM", () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
  for (const f of ["src", "server", "content"].flatMap(walk).filter((p) => /\.(js|css)$/.test(p))) {
    const s = readFileSync(f, "utf8");
    assert.ok(!s.startsWith("\uFEFF"), `${f} has BOM`);
    assert.ok(!/\u00c2[\u0080-\u00bf]|\u00c3[\u0080-\u00bf]|\u00e2\u20ac/.test(s), `${f} has mojibake`);
  }
});

const speech = "I think technology helps people because we can talk to friends every day";

test("speaking feedback: unavailable coach, validation, success and fallback on error", async () => {
  let s = await setup({ available: () => false });
  assert.equal((await s.call({ prompt: "p", transcript: speech })).data.available, false);
  assert.match((await s.call({ prompt: "p", transcript: speech })).data.reason, /GEMINI_API_KEY/);
  s.server.close();

  let fail = false;
  s = await setup({ available: () => true, review: async () => { if (fail) throw new Error("down"); return { level: "B1", overall: 2 }; } });
  try {
    assert.equal((await s.call({ prompt: "p", transcript: "too short" })).status, 400);
    assert.equal((await s.call({ transcript: speech })).status, 400);
    const ok = await s.call({ prompt: "p", transcript: speech, seconds: 30 });
    assert.equal(ok.data.available, true);
    fail = true;
    const failed = (await s.call({ prompt: "p", transcript: speech })).data;
    assert.equal(failed.available, false);
    assert.match(failed.reason, /down/);
  } finally {
    s.server.close();
  }
});

test("provider chain falls back when Gemini is overloaded and reports every failure", async () => {
  const { generate } = await import("../server/coach.js");
  const saved = { fetch: globalThis.fetch, env: { ...process.env } };
  const calls = [];
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  try {
    Object.assign(process.env, { AI_PROVIDERS: "gemini,deepseek", GEMINI_API_KEY: "g", DEEPSEEK_API_KEY: "d" });
    globalThis.fetch = async (url, init) => {
      calls.push(String(url));
      if (String(url).includes("googleapis")) return reply(503, { error: { message: "This model is currently experiencing high demand." } });
      assert.equal(init.headers.authorization, "Bearer d");
      assert.equal(JSON.parse(init.body).response_format.type, "json_object");
      return reply(200, { choices: [{ message: { content: '```json\n{"level":"B2"}\n```' } }] });
    };
    assert.deepEqual(await generate("sys", "text", { type: "OBJECT", properties: { level: { type: "STRING" } } }, 100), { level: "B2" });
    assert.equal(calls.filter((u) => u.includes("googleapis")).length, 4);
    assert.ok(calls.at(-1).includes("deepseek"));

    globalThis.fetch = async (url) => String(url).includes("deepseek") ? reply(402, { error: { message: "Insufficient Balance" } }) : reply(503, {});
    await assert.rejects(generate("sys", "text", { type: "OBJECT", properties: {} }, 100), /Gemini \(.*503.*DeepSeek 402: Insufficient Balance/);
  } finally {
    globalThis.fetch = saved.fetch;
    for (const k of ["AI_PROVIDERS", "GEMINI_API_KEY", "DEEPSEEK_API_KEY"]) if (k in saved.env) process.env[k] = saved.env[k]; else delete process.env[k];
  }
});

test("Groq model that no longer exists: tries known models, then the ones the key can list", async () => {
  const { generate } = await import("../server/coach.js");
  const saved = { fetch: globalThis.fetch, env: { ...process.env } };
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const used = [];
  try {
    Object.assign(process.env, { AI_PROVIDERS: "groq", GROQ_API_KEY: "k" });
    delete process.env.GROQ_MODEL;
    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith("/models")) return reply(200, { data: [{ id: "whisper-large-v3" }, { id: "new-llm-2026", active: true }] });
      const { model } = JSON.parse(init.body);
      used.push(model);
      if (model !== "new-llm-2026") return reply(404, { error: { message: `The model \`${model}\` does not exist or you do not have access to it.` } });
      return reply(200, { choices: [{ message: { content: '{"level":"B1"}' } }] });
    };
    assert.deepEqual(await generate("sys", "text", { type: "OBJECT", properties: {} }, 100), { level: "B1" });
    assert.ok(used.includes("llama-3.3-70b-versatile") && !used.includes("whisper-large-v3"));
    used.length = 0;
    await generate("sys", "text", { type: "OBJECT", properties: {} }, 100);
    assert.equal(used[0], "new-llm-2026");
  } finally {
    globalThis.fetch = saved.fetch;
    for (const k of ["AI_PROVIDERS", "GROQ_API_KEY", "GROQ_MODEL"]) if (k in saved.env) process.env[k] = saved.env[k]; else delete process.env[k];
  }
});

test("four-level scale for writing, and phrasal verb detection", async () => {
  const { calibrateWriting } = await import("../server/coach.js");
  const { usesPhrasal, phrasalById } = await import("../content/phrasal-verbs.js");
  assert.equal(cleanWritingFeedback({ level: "B1+", scores: {} }).level, "B1");
  const short = calibrateWriting({ level: "B2", overall: 3.5, scores: { task: 4, organisation: 3, vocabulary: 3.5, grammar: 3.5 } }, { text: "I like my city because it is big and the people are nice.", min: 150 });
  assert.equal(short.level, "A1");
  assert.ok(short.scores.task <= 1);
  assert.ok(usesPhrasal("Yesterday I finally gave it up", phrasalById("give up")));
  assert.ok(usesPhrasal("We are running out of time", phrasalById("run out of")));
  assert.ok(!usesPhrasal("I gave him a present", phrasalById("give up")));
});

test("speaking feedback reports the phrasal verb of the day from the transcript", async () => {
  const s = await setup({ available: () => true, review: async ({ phrasal }) => ({ level: "B1", overall: 2, scores: {}, phrasal: phrasal ? { used: true, correct: true, comment: "Nice." } : undefined }) });
  try {
    const used = await s.call({ prompt: "p", transcript: "I think we should cut down on sugar because it is bad for our health", phrasal: "cut down on" });
    assert.deepEqual(used.data.feedback.phrasal, { pv: "cut down on", used: true, correct: true, comment: "Nice." });
    const missing = await s.call({ prompt: "p", transcript: "I think technology helps people because we can talk every day", phrasal: "cut down on" });
    assert.equal(missing.data.feedback.phrasal.used, false);
    assert.equal(missing.data.feedback.phrasal.correct, false);
  } finally {
    s.server.close();
  }
});

test("lesson attempts accept any 8 distinct items drawn from the lesson pool", async () => {
  const { drawLesson, lessonIndex } = await import("../content/index.js");
  const s = await setup({ available: () => false });
  const post = async (results) => {
    const res = await fetch(`${s.base}/lesson`, { method: "POST", headers: { cookie: s.cookie, "content-type": "application/json" }, body: JSON.stringify({ lessonId: "c1-l1", results }) });
    return { status: res.status, data: await res.json() };
  };
  try {
    const lesson = lessonIndex.get("c1-l1");
    for (let i = 0; i < 5; i += 1) {
      const set = drawLesson(lesson);
      const r = await post(set.map((e) => ({ id: e.id, ok: true })));
      assert.equal(r.status, 200, JSON.stringify(r.data));
      assert.equal(r.data.score, 100);
    }
    const drawn = drawLesson(lesson);
    assert.equal((await post(drawn.slice(0, 7).map((e) => ({ id: e.id, ok: true })))).status, 400);
    assert.equal((await post([...drawn.slice(0, 7), { id: "c9-l1-1", ok: true }].map((e) => ({ id: e.id, ok: true })))).status, 400);
    assert.equal((await post([...drawn.slice(0, 7), drawn[0]].map((e) => ({ id: e.id, ok: true })))).status, 400);
  } finally {
    s.server.close();
  }
});
