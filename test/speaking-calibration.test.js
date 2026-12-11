import test from "node:test";
import assert from "node:assert/strict";
import { cleanSpeakingFeedback, SPEAKING_SYSTEM, INSUFFICIENT } from "../server/coach.js";
import { basicGrammar, STRUCTURES } from "../server/basic-grammar.js";
import { CALIBRATION, CASES } from "./speaking-cases.js";

const DIMENSIONS = ["grammaticalAccuracy", "grammaticalRange", "lexicalResource", "coherenceCohesion", "taskAchievement"];
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const rank = (l) => LEVELS.indexOf(l);
const uses = (c) => c.uses.map(([structure, said, better]) => ({ structure, said, verdict: better ? "wrong" : "correct", better: better || said }));
const answer = (c, { level, accuracy = level, basic = [] }) => ({
  level, summary: `This is a solid ${level} answer. The ideas are clear.`, strengths: [], uncertain: [], optional_level_up: [], basic_grammar: basic,
  grammatical_errors: [], followUp: { target: "", focus: "f", activity: "Say more." },
  dimensions: Object.fromEntries(DIMENSIONS.map((d) => [d, { level: d === "grammaticalAccuracy" ? accuracy : level, evidence: "e", quotes: c.quotes }])),
});

test("calibration rule: the evaluation instructions carry it word for word", () => {
  assert.ok(SPEAKING_SYSTEM.includes("Do not assign B1 or higher if the response contains frequent, systematic errors in basic A1/A2 grammar (such as third-person singular -s omissions, basic pluralization errors like 'many person', or missing future auxiliaries 'will'), regardless of how well the ideas are organized."));
});

for (const c of CALIBRATION) {
  for (const q of c.quotes) assert.ok(c.transcript.toLowerCase().includes(q.toLowerCase()), `${c.id} quote: ${q}`);
  // An attentive model that still inflates the level, and one that reports no basic error at all.
  for (const [who, basic] of [["lists the errors but claims B2", uses(c)], ["misses every basic error and claims B2", []]]) {
    test(`case ${c.id}: the model ${who}`, () => {
      const f = cleanSpeakingFeedback(answer(c, { level: "B2", basic }), c.transcript);
      assert.equal(f.basic_grammar.capped, c.capped, f.basic_grammar.pattern);
      assert.ok(c.levels.includes(f.level), `${f.level} not in ${c.levels}`);
      if (!c.capped) return;
      // The scores and the text tell the same story as the level.
      assert.ok(rank(f.dimensions.grammaticalAccuracy.level) <= rank("A2"));
      assert.ok(rank(f.dimensions.grammaticalRange.level) <= rank("B1"));
      assert.equal(f.dimensions.lexicalResource.level, "B2", "what the vocabulary showed is still reported");
      assert.match(f.level_reason, /below B1/);
      assert.doesNotMatch(f.summary, /B2/);
      assert.equal(f.followUp.kind, "weakness");
      const main = f.basic_grammar.structures[0];
      for (const key of ["name", "rule", "es", "practice"]) assert.ok(main[key]);
      for (const e of main.errors) assert.ok(c.transcript.toLowerCase().includes(e.said.toLowerCase()), e.said);
    });
  }
}

test("a model that judged B1 honestly keeps B1 on the functional cases", () => {
  for (const c of CALIBRATION.filter((x) => ["B-occasional", "E-functional"].includes(x.id))) {
    const f = cleanSpeakingFeedback(answer(c, { level: "B1", basic: uses(c) }), c.transcript);
    assert.equal(f.level, "B1", c.id);
    assert.equal(f.dimensions.grammaticalAccuracy.level, "B1", c.id);
    assert.equal(f.level_reason, "");
    assert.equal(f.basic_grammar.pattern, "occasional", c.id);
    assert.equal(f.grammatical_errors.length, 1, "the slip is still shown");
  }
});

test("too little speech, or a transcript full of doubts, gives no level in any score", () => {
  const short = CALIBRATION.at(-1);
  const f = cleanSpeakingFeedback(answer(short, { level: "B2" }), short.transcript);
  assert.equal(f.level, INSUFFICIENT);
  assert.match(f.level_reason, /11 words/);
  for (const d of DIMENSIONS) assert.equal(f.dimensions[d].level, INSUFFICIENT);
  const c = CALIBRATION[1];
  const noisy = cleanSpeakingFeedback({ ...answer(c, { level: "B1" }), uncertain: [{ segment: c.transcript.split(" ").slice(0, 25).join(" "), note: "n" }] }, c.transcript);
  assert.equal(noisy.level, INSUFFICIENT);
  assert.match(noisy.level_reason, /misheard/);
});

test("good vocabulary and organisation lift the level one step above grammatical accuracy at most", () => {
  const c = CALIBRATION[4];
  assert.equal(cleanSpeakingFeedback(answer(c, { level: "B2", accuracy: "A1" }), c.transcript).level, "A2");
  assert.equal(cleanSpeakingFeedback(answer(c, { level: "B2", accuracy: "B1" }), c.transcript).level, "B2");
});

const pattern = (text, list = []) => basicGrammar(text, list).pattern;
test("frequency: occasional, repeated, systematic and persistent are told apart", () => {
  assert.equal(pattern("she works in a bank and she has a car"), "none");
  assert.equal(pattern("she work in a bank and she has a car"), "occasional");
  assert.equal(pattern("she work in a bank and she have a car"), "repeated");
  assert.equal(pattern("she work in a bank she have a car and he live alone"), "systematic");
  assert.equal(pattern("she work in a bank and she has a car but she goes by bus he lives there she plays tennis he have a dog he needs help and she live here"), "repeated", "three errors, more correct uses");
  assert.equal(pattern("she work every day and she have two brother and many person like her"), "persistent");
});

test("the sentences in the request are recognised, and their correct forms are not", () => {
  const all = (t) => basicGrammar(t).structures.flatMap((s) => s.errors.map((e) => e.better));
  assert.deepEqual(all("She work every day."), ["she works"]);
  assert.deepEqual(all("Many person think that it is good."), ["many people"]);
  assert.deepEqual(all("Tomorrow I go to the university."), ["tomorrow I will go"]);
  assert.deepEqual(all("He don't understand."), ["he doesn't"]);
  assert.deepEqual(all("She have two brothers."), ["she has"]);
  for (const ok of ["She works every day.", "Many people think that it is good.", "Tomorrow I will go to the university.", "He doesn't understand.", "She has two brothers."]) assert.deepEqual(all(ok), [], ok);
});

test("correct English is never counted as a basic error", () => {
  for (const ok of [
    "does she work here and did he go home", "I saw her work and I heard him sing", "she can work and he will study", "I suggest that she take a break",
    "let it go and make it work", "my friends and my brother live here", "people who live with my brother work a lot", "I helped my mother cook and watched my son play",
    "a two day trip and a ten minute walk", "tomorrow I have to work", "when I go there tomorrow I will call you", "tomorrow I am going to the beach", "tomorrow my train leaves at eight",
    "the thing about people is trust", "she put it there and he cut the bread", "I have many friends and several ideas", "if she had money she would travel", "he and she work together", "I used to live there and she did too",
    "tomorrow I can go with you", "next year we are travelling to Spain", "should he need help I am here", "she must have known", "what does my sister think", "I want my son to study and my daughter too",
    "I think it have", // a fragment the recognizer may have cut
  ]) assert.equal(pattern(ok), "none", `${ok}: ${JSON.stringify(basicGrammar(ok).structures.map((s) => s.errors))}`);
  for (const c of CASES.filter((x) => !x.errors.length)) assert.equal(pattern(c.transcript), "none", c.id);
});

test("self-corrections and words the recognizer may have misheard do not count", () => {
  assert.equal(pattern("she work she works in a bank"), "none");
  const c = CALIBRATION[0];
  assert.equal(basicGrammar(c.transcript, uses(c), () => true).pattern, "none");
});

test("evidence from the model counts only when it was said and changes that structure", () => {
  const text = "she works in a bank and she likes it and I went there yesterday";
  const claim = (structure, said, better) => ({ structure, said, better, verdict: "wrong" });
  assert.equal(pattern(text, [
    claim("third_person_s", "he work", "he works"), // never said
    claim("third_person_s", "she works", "she is working"), // not that structure
    claim("plural", "in a bank", "at a bank"), claim("future", "I went there", "I travelled there"),
    claim("past_simple", "I went there", "I visited it"), claim("nonsense", "she likes", "she enjoys"), null, {},
  ]), "none");
  // The same short phrase listed three times was said once.
  const once = claim("past_simple", "last night we eat", "last night we ate");
  assert.equal(basicGrammar("last night we eat pizza and it was good", [once, once, once]).structures[0].wrong, 1);
});

test("every structure has what the learner needs to fix it", () => {
  for (const [id, s] of Object.entries(STRUCTURES)) for (const key of ["name", "rule", "es", "practice"]) assert.ok(s[key]?.length > 8 || key === "name", `${id}.${key}`);
});

test("correct plans, groups of people and -ing subjects are never reported as basic errors", () => {
  for (const ok of [
    "tomorrow I have an exam at nine and next week I have a job interview and next month I have my sister's wedding",
    "next week we play against Barcelona and tomorrow we meet at eight", "tomorrow I work until six and next week we travel to Lima",
    "helping people is important to me", "meeting new people is fun",
    "my cousin Ana and my brother live in Quito", "on Sundays me and my brother play football", "my best friend Carlos and my sister work in the same office",
    "in my house my father cooks and my cousin Ana and my brother wash the dishes",
  ]) assert.equal(pattern(ok), "none", `${ok}: ${JSON.stringify(basicGrammar(ok).structures.map((s) => s.errors))}`);
  const exam = "I am quite busy these days because I am finishing my degree. Tomorrow I have an exam at nine, so tonight I will review my notes. Next week I have a job interview with a company that I really like. And next month I have my sister's wedding, which means that everybody in my family is nervous.";
  const c = { quotes: ["because I am finishing my degree", "so tonight I will review my notes", "which means that"] };
  assert.equal(cleanSpeakingFeedback(answer(c, { level: "B2" }), exam).level, "B2");
  assert.equal(pattern("tomorrow I have an exam", [{ structure: "future", said: "tomorrow I have an exam", better: "tomorrow I will have an exam", verdict: "wrong" }]), "none", "not even when the model says so");
  // What really is wrong is still found.
  assert.notEqual(pattern("tomorrow I go to the university and next week I buy a car"), "none");
  assert.notEqual(pattern("my sister studies and my brother live in Quito"), "none");
  assert.equal(pattern("my sister very intelligent and she work in a bank and she have a car and she live alone"), "systematic");
});
