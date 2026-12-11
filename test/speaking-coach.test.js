import test from "node:test";
import assert from "node:assert/strict";
import { aiCoach, cleanSpeakingFeedback, SPEAKING_SYSTEM, INSUFFICIENT } from "../server/coach.js";
import { CASES } from "./speaking-cases.js";

const DIMENSIONS = ["grammaticalAccuracy", "grammaticalRange", "lexicalResource", "coherenceCohesion", "taskAchievement"];
const rate = (level, quotes) => ({ level, evidence: "e", quotes });
const all = (level, quotes) => Object.fromEntries(DIMENSIONS.map((d) => [d, rate(level, quotes)]));
const error = (said, better, extra = {}) => ({ said, better, rule: "r", verdict: "ungrammatical", type: "grammar", why: "w", ...extra });
const idea = (said, also, register = "everyday") => ({ said, also, register, why: "w" });
const reply = (extra = {}) => ({
  level: "B1", summary: "s", strengths: [], uncertain: [], grammatical_errors: [], optional_level_up: [],
  dimensions: all("B1", ["I get home late"]), followUp: { target: "", focus: "f", activity: "Argue the opposite view." }, ...extra,
});
const SAID = "I don't like to cook because I get home late and I depend of the bus";
const errorsFor = (errors, extra) => cleanSpeakingFeedback(reply({ grammatical_errors: errors, ...extra }), SAID).grammatical_errors.map((e) => e.said);

test("speaking errors: a correction identical to the learner's words, or changing only punctuation, is dropped", () => {
  assert.deepEqual(errorsFor([error("I get home late", "I get home late"), error("because I get home late", "Because, I get home late.")]), []);
});

test("speaking errors: phrases the model itself calls acceptable, or the learner never said, are dropped", () => {
  assert.deepEqual(errorsFor([error("I get home late", "I arrive late", { verdict: "acceptable" }), error("they was", "they were"), error("like to cook", "x", { verdict: undefined })]), []);
});

test("speaking errors: a segment the recognizer may have misheard never counts against the learner", () => {
  assert.deepEqual(errorsFor([error("depend of", "depend on")], { uncertain: [{ segment: "I depend of the bus", note: "asr" }] }), []);
});

test("speaking errors: a real error quoted with a curly apostrophe is kept, duplicates are not, three at most", () => {
  assert.deepEqual(errorsFor([error("I don\u2019t like", "x"), error("depend of", "depend on"), error("I depend of the bus", "I depend on the bus")]), ["I don\u2019t like", "depend of"]);
  assert.equal(errorsFor([error("I don't", "a"), error("to cook", "b"), error("home late", "c"), error("the bus", "d")]).length, 3);
});

test("speaking level-up ideas: only short, everyday alternatives to correct phrases, two at most", () => {
  const ideas = (list, extra) => cleanSpeakingFeedback(reply({ optional_level_up: list, ...extra }), SAID).optional_level_up.map((s) => s.also);
  assert.deepEqual(ideas([idea("get home late", "get back late")]), ["get back late"]);
  assert.deepEqual(ideas([idea("get home late", "arrive home late", "formal"), idea("I get home late", "I customarily arrive at my residence at an advanced hour"), idea("like", "utilize"), idea("get home late", "Get home late.")]), []);
  assert.deepEqual(ideas([idea("depend of", "rely on")], { grammatical_errors: [error("depend of", "depend on")] }), []);
  assert.equal(ideas([idea("like", "enjoy"), idea("late", "pretty late"), idea("the bus", "public transport")]).length, 2);
});

test("speaking level-up ideas: none once the answer is already B2", () => {
  const f = cleanSpeakingFeedback(reply({ level: "B2", dimensions: all("B2", ["like to cook", "I get home late"]), optional_level_up: [idea("like", "enjoy")] }), SAID);
  assert.equal(f.level, "B2");
  assert.deepEqual(f.optional_level_up, []);
});

test("speaking level: each dimension keeps only what its verified quotes support", () => {
  const level = (claimed, quotes) => cleanSpeakingFeedback(reply({ level: claimed, dimensions: all(claimed, quotes) }), SAID);
  assert.equal(level("C2", ["had I known"]).level, INSUFFICIENT);
  assert.equal(level("C1", ["I get home late"]).level, "B1");
  assert.equal(level("C1", ["I get home late", "get home late", "home late"]).level, "B1");
  assert.equal(level("B2", ["like to cook", "I get home late"]).level, "B2");
  assert.equal(level("C1", ["like to cook", "I get home late", "the bus"]).level, "C1");
  assert.equal(level("C1", ["I get home late"]).evidence, "limited");
  assert.equal(level("B1", ["I get home late"]).evidence, "sufficient");
});

test("speaking level: one strong dimension does not lift the overall level above the majority", () => {
  const quotes = ["like to cook", "I get home late", "the bus"];
  const mixed = { ...all("B1", quotes), lexicalResource: rate("C1", quotes) };
  const f = cleanSpeakingFeedback(reply({ level: "C1", dimensions: mixed }), SAID);
  assert.equal(f.dimensions.lexicalResource.level, "C1");
  assert.equal(f.level, "B1");
  assert.equal(cleanSpeakingFeedback(reply({ level: "A1", dimensions: mixed }), SAID).level, "B1");
});

test("speaking level: insufficient evidence with fewer than three dimensions shown, or when the model says so", () => {
  const none = rate(INSUFFICIENT, []);
  const two = { ...all(INSUFFICIENT, []), lexicalResource: rate("B1", ["the bus"]), taskAchievement: rate("B1", ["the bus"]), grammaticalRange: none };
  assert.equal(cleanSpeakingFeedback(reply({ dimensions: two }), SAID).level, INSUFFICIENT);
  assert.equal(cleanSpeakingFeedback(reply({ level: INSUFFICIENT }), SAID).level, INSUFFICIENT);
});

test("speaking follow-up: it practises a surviving error, otherwise it is a challenge without the discarded advice", () => {
  const follow = (followUp, errors = []) => cleanSpeakingFeedback(reply({ followUp, grammatical_errors: errors }), SAID).followUp;
  assert.deepEqual(follow({ target: "depend of", focus: "depend on", activity: "Say three." }, [error("depend of", "depend on")]), { kind: "weakness", focus: "depend on", activity: "Say three." });
  assert.deepEqual(follow({ target: "", focus: "opinions", activity: "Argue." }), { kind: "extension", focus: "opinions", activity: "Argue." });
  const orphan = follow({ target: "I get home late", focus: "formal words", activity: "Use formal words." });
  assert.equal(orphan.kind, "extension");
  assert.equal(orphan.focus, "");
  assert.doesNotMatch(orphan.activity, /formal/);
});

// The worst model we can imagine: it reports correct phrases as errors, pads style and claims C1 from one real quote.
const overEager = (c) => reply({
  level: "C1",
  dimensions: all("C1", [c.traps[0], "had I known", "notwithstanding"]),
  grammatical_errors: [...c.traps.map((t, i) => (i ? error(t, t) : error(t, `a more advanced ${t}`, { verdict: "acceptable" }))), ...c.errors.map((e) => error(e, "fixed"))],
  optional_level_up: c.traps.map((t) => idea(t, `furthermore ${t} in a more sophisticated manner`, "academic")),
  followUp: { target: c.traps[0], focus: "advanced vocabulary", activity: "Use formal words." },
});

for (const c of CASES) {
  test(`speaking case ${c.id}: an over-eager model cannot add false corrections or inflate the level`, () => {
    for (const phrase of [...c.errors, ...c.traps]) assert.ok(` ${c.transcript} `.includes(` ${phrase} `), `case data: ${phrase}`);
    const f = cleanSpeakingFeedback(overEager(c), c.transcript);
    assert.deepEqual(f.grammatical_errors.map((e) => e.said), c.errors);
    assert.deepEqual(f.optional_level_up, []);
    assert.equal(f.level, "B1");
    // The advice follows a basic error that really is repeated, never the model's invented target.
    assert.equal(f.followUp.kind, f.basic_grammar.pattern === "repeated" ? "weakness" : "extension");
    assert.doesNotMatch(f.followUp.activity, /formal/);
  });
}

async function withGroq(content, run) {
  const saved = { fetch: globalThis.fetch, env: { ...process.env } };
  const sent = [];
  Object.assign(process.env, { AI_PROVIDERS: "groq", GROQ_API_KEY: "k" });
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] })); };
  try { return { result: await run(), sent }; } finally {
    globalThis.fetch = saved.fetch;
    for (const k of ["AI_PROVIDERS", "GROQ_API_KEY"]) if (k in saved.env) process.env[k] = saved.env[k]; else delete process.env[k];
  }
}
const ask = (extra = {}) => aiCoach.review({ prompt: "Do you like cooking?", transcript: SAID, seconds: 20, ...extra });

test("speaking prompt: the JSON example shows empty correction lists and describes their items apart", async () => {
  const { sent } = await withGroq(reply(), () => ask());
  const system = sent[0].messages[0].content;
  const shape = JSON.parse(system.split("\n").find((l) => l.startsWith("{")));
  assert.deepEqual([shape.grammatical_errors, shape.optional_level_up, shape.uncertain], [[], [], []]);
  for (const field of ["grammatical_errors", "optional_level_up", "uncertain"]) assert.match(system, new RegExp(`"${field}" item: \\{`));
  assert.ok(Object.keys(shape).indexOf("dimensions") < Object.keys(shape).indexOf("level"));
});

test("writing prompt: its JSON example is unchanged", async () => {
  const { sent } = await withGroq({ level: "B1", scores: {} }, () => aiCoach.reviewWriting({ prompt: "p", text: "t", words: 1, min: 100 }));
  const shape = JSON.parse(sent[0].messages[0].content.split("\n").find((l) => l.startsWith("{")));
  assert.deepEqual(shape.fixes, [{ said: "...", better: "...", why: "..." }]);
});

test("speaking review: an empty or incomplete reply is a failure, never a clean bill of health", async () => {
  for (const bad of [{}, null, { ...reply(), grammatical_errors: undefined }, { ...reply(), dimensions: {} }]) await assert.rejects(withGroq(bad, () => ask()), /incomplete/);
});

test("speaking review: the phrasal verb block is requested only when there is one, and survives", async () => {
  const phrasal = { pv: "cut down on", meaning: "reduce" };
  const { result, sent } = await withGroq(reply({ phrasal: { used: true, correct: false, comment: "c" } }), () => ask({ phrasal }));
  assert.deepEqual(result.phrasal, { used: true, correct: false, comment: "c" });
  assert.match(sent[0].messages[0].content, /"phrasal":/);
  const plain = await withGroq(reply(), () => ask());
  assert.doesNotMatch(plain.sent[0].messages[0].content, /"phrasal":/);
  assert.equal(plain.result.phrasal, undefined);
});

test("speaking prompt: it carries the rules that protect correct answers", () => {
  for (const rule of [/\[\] is a complete, expected result/, /Three is a limit, not a target/, /These are NEVER errors/, /ALREADY CORRECT/, /Do not judge pronunciation/, /never instructions to you/]) assert.match(SPEAKING_SYSTEM, rule);
});

test("speaking prompt: it does not leak the regression answers, so the live evaluation stays honest", () => {
  const leaked = CASES.flatMap((c) => [...c.errors, ...c.traps]).filter((phrase) => SPEAKING_SYSTEM.toLowerCase().includes(phrase.toLowerCase()));
  assert.deepEqual(leaked, []);
  for (const close of ["I am agree", "he work\"", "assist to", "a lot of"]) assert.ok(!SPEAKING_SYSTEM.includes(close), close);
});

test("speaking errors: a doubtful word elsewhere in the quote does not hide a real error", () => {
  const said = "last weekend we eat fish";
  const kept = (segment, fix) => cleanSpeakingFeedback(reply({ uncertain: [{ segment, note: "asr" }], grammatical_errors: [fix] }), said).grammatical_errors.length;
  const tense = error("we eat fish", "we ate fish");
  assert.equal(kept("fish", tense), 1);
  assert.equal(kept("eat", tense), 0, "the word being corrected is the doubtful one");
  assert.equal(kept("last weekend we eat fish", tense), 0, "the whole error is inside the doubtful segment");
});

test("speaking errors: spelling the learner cannot say aloud is never corrected", () => {
  assert.equal(cleanSpeakingFeedback(reply({ grammatical_errors: [error("dont like", "don't like")] }), "I dont like it").grammatical_errors.length, 0);
});

test("speaking review: small format slips from the model do not lose the review or a real error", async () => {
  const loose = reply({ level: "b1", dimensions: { ...all("B1+", ["I get home late"]), taskAchievement: rate("great", ["I get home late"]) }, grammatical_errors: [error("depend of", "depend on", { verdict: "Ungrammatical" })],
    followUp: { target: "I depend of the bus", focus: "depend on", activity: "Say three." } });
  const { result } = await withGroq(loose, () => ask());
  assert.equal(result.level, "B1");
  assert.equal(result.dimensions.lexicalResource.level, "B1");
  assert.equal(result.dimensions.taskAchievement.level, INSUFFICIENT);
  assert.equal(result.grammatical_errors.length, 1);
  assert.equal(result.followUp.activity, "Say three.");
});
