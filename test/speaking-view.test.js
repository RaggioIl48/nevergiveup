import test from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";

let recognizer = null;
class Recognition {
  constructor() { recognizer = this; }
  start() {}
  stop() { this.stopped = true; }
  say(text, isFinal) { this.onresult({ results: [Object.assign([{ transcript: text, confidence: 0.9 }], { isFinal })] }); }
}
const requests = [];
let feedback = {};
const { root, fire } = installFakeDom({
  Recognition,
  fetch: async (url, init) => {
    if (String(url).includes("/speaking/feedback")) requests.push(JSON.parse(init.body));
    return { ok: true, json: async () => ({ available: true, feedback }) };
  },
});
const { speakingView } = await import("../src/views/labs.js");

const base = { level: "B1", evidence: "sufficient", summary: "s", dimensions: {}, strengths: [], uncertain: [], grammatical_errors: [], optional_level_up: [], followUp: { kind: "extension", focus: "", activity: "a" } };
const tick = () => new Promise((r) => setTimeout(r, 5));
async function speakAndFinish(interim, final) {
  requests.length = 0;
  fire("hashchange");
  await speakingView(root, { me: { user: { level: "B1" } } });
  await root.button("Start prep").click();
  await root.button("Skip to speaking").click();
  recognizer.say(interim, false);
  const finishing = root.button("Finish").click();
  await tick();
  assert.equal(requests.length, 0, "nothing is sent while the text is provisional");
  if (final) recognizer.say(final, true);
  recognizer.onend();
  await finishing;
  await tick(); // the click handler does not wait for the review
}
const INTERIM = "I think that technology helps people in there";
const FINAL = "I think that technology helps people in their daily lives";

test("speaking sends only the recognizer's final transcript", async () => {
  feedback = base;
  await speakAndFinish(INTERIM, FINAL);
  assert.deepEqual(requests.map((r) => r.transcript), [FINAL]);
});

test("speaking never sends provisional text by itself: the learner checks it and presses Review", async () => {
  feedback = base;
  await speakAndFinish(INTERIM, null);
  assert.equal(requests.length, 0);
  assert.equal(root.byTag("textarea")[0].value, INTERIM);
  root.byTag("textarea")[0].value = FINAL;
  await root.button("Review").click();
  await tick();
  assert.deepEqual(requests.map((r) => r.transcript), [FINAL]);
});

test("speaking: changing the prompt while the transcript settles sends nothing", async () => {
  fire("hashchange");
  requests.length = 0;
  await speakingView(root, { me: { user: { level: "B1" } } });
  await root.button("Start prep").click();
  await root.button("Skip to speaking").click();
  recognizer.say(FINAL, true);
  const old = recognizer;
  const finishing = root.button("Finish").click();
  await root.button("Another prompt").click();
  old.onend();
  await finishing;
  await tick(); // the click handler does not wait for the review
  assert.equal(requests.length, 0);
  assert.ok(root.button("Start prep"));
});

test("speaking feedback: no errors shows a clear confirmation", async () => {
  feedback = base;
  await speakAndFinish(INTERIM, FINAL);
  assert.match(root.byClass("feedback-ok")[0].textContent, /No errors found in this answer/);
  assert.equal(root.byClass("fix-said").length, 0);
});

test("speaking feedback: optional ideas are collapsed and never look like errors", async () => {
  feedback = { ...base, grammatical_errors: [{ type: "grammar", said: "he work", better: "he works", why: "w" }], optional_level_up: [{ said: "helps people", also: "makes life easier", why: "common" }] };
  await speakAndFinish(INTERIM, FINAL);
  assert.deepEqual(root.byClass("fix-said").map((e) => e.textContent), ["\u201che work\u201d"]);
  assert.equal(root.byClass("feedback-ok").length, 0);
  const box = root.byClass("level-up")[0];
  assert.equal(box.tagName, "DETAILS");
  assert.equal(box.attrs.open, undefined);
  assert.match(box.textContent, /Already correct/);
  assert.match(box.textContent, /makes life easier/);
  assert.equal(box.byClass("fix-said").length + box.byClass("fix-better").length, 0);
});

test("speaking feedback: limited evidence is explained next to the level", async () => {
  feedback = { ...base, evidence: "limited" };
  await speakAndFinish(INTERIM, FINAL);
  assert.equal(root.byClass("evidence-note").length, 1);
  feedback = base;
  await speakAndFinish(INTERIM, FINAL);
  assert.equal(root.byClass("evidence-note").length, 0);
});

test("speaking feedback: repeated basic errors show the words, the rule and an exercise, and are not listed twice", async () => {
  const s = { structure: "third_person_s", name: "Third person -s", rule: "Add -s.", es: "Lleva -s.", practice: "Say five sentences.", pattern: "systematic", wrong: 4, right: 1, errors: [{ said: "she work", better: "she works" }] };
  feedback = { ...base, level: "A2", level_reason: "Basic grammar errors were frequent here.", basic_grammar: { pattern: "systematic", capped: true, structures: [s] },
    grammatical_errors: [{ type: "grammar", said: "She work in", better: "She works in", rule: "r", why: "w" }, { type: "grammar", said: "depend of", better: "depend on", rule: "preposition", why: "w" }] };
  await speakAndFinish(INTERIM, FINAL);
  const text = root.byClass("basics")[0].textContent;
  for (const part of ["she work", "she works", "Add -s.", "Say five sentences.", "4 of 5"]) assert.ok(text.includes(part), part);
  assert.deepEqual(root.byClass("fix-said").map((e) => e.textContent), ["“she work”", "“depend of”"]);
  assert.match(root.byClass("level-why")[0].textContent, /frequent/);
  assert.equal(root.byClass("feedback-ok").length, 0);
});

// The view keeps module-level timers only while recording; leaving the page must release them.
test.after(() => fire("hashchange"));

test("speaking feedback: with words possibly misheard, it does not promise there were no errors", async () => {
  feedback = { ...base, uncertain: [{ segment: "their daily lives", note: "n" }] };
  await speakAndFinish(INTERIM, FINAL);
  assert.doesNotMatch(root.byClass("feedback-ok")[0].textContent, /No errors found/);
  assert.match(root.byClass("feedback-ok")[0].textContent, /No clear errors.*misheard/);
});

test("speaking: an empty interim result after the final text does not force a manual review", async () => {
  feedback = base;
  requests.length = 0;
  fire("hashchange");
  await speakingView(root, { me: { user: { level: "B1" } } });
  await root.button("Start prep").click();
  await root.button("Skip to speaking").click();
  recognizer.onresult({ results: [Object.assign([{ transcript: FINAL, confidence: 0.9 }], { isFinal: true }), Object.assign([{ transcript: "", confidence: 0 }], { isFinal: false })] });
  const finishing = root.button("Finish").click();
  recognizer.onend();
  await finishing;
  await tick();
  assert.equal(requests.length, 1);
});
