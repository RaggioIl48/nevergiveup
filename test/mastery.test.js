import test from "node:test";
import assert from "node:assert/strict";
import { answer, stateOf, isDue, weakestRung, RUNGS, DAY } from "../content/course/mastery.js";

const T0 = Date.UTC(2026, 0, 1, 12);
const ok = (s, rung, day, extra = {}) => answer(s, { ok: true, rung, ctx: "daily", now: T0 + day * DAY, ...extra });
const bad = (s, rung, day) => answer(s, { ok: false, rung, ctx: "daily", now: T0 + day * DAY });

test("mastery: one right answer, or many in one sitting, never means mastered", () => {
  let s = ok(null, "recognise", 0);
  assert.equal(stateOf(null), "new");
  assert.equal(stateOf(s), "recognised");
  for (const rung of RUNGS) for (const ctx of ["daily", "work", "travel"]) s = ok(s, rung, 0, { ctx });
  assert.equal(stateOf(s), "usable");
  assert.ok(s.stability <= 1, "cramming does not stretch the interval");
});

test("mastery: choice answers alone stay at recognised however long they are remembered", () => {
  let s = null;
  for (const day of [0, 2, 6, 14, 30, 70, 150]) s = ok(s, "recognise", day);
  assert.ok(s.stability > 21);
  assert.equal(stateOf(s), "recognised");
});

test("mastery: usable needs recall and application in two contexts; mastered adds production and weeks of retention", () => {
  let s = ok(ok(null, "recall", 0), "apply", 0);
  assert.equal(stateOf(s), "recognised", "same context twice");
  s = ok(s, "apply", 2, { ctx: "work" });
  assert.equal(stateOf(s), "usable");
  s = ok(s, "produce", 5);
  assert.equal(stateOf(s), "usable", "not retained for long enough yet");
  for (const day of [12, 30, 70]) s = ok(s, "apply", day, { ctx: "travel" });
  assert.equal(stateOf(s), "mastered");
  assert.equal(stateOf(bad(s, "apply", 120)), "usable", "forgetting takes the badge away");
});

test("schedule: intervals grow after waiting, harder retrieval grows them more, and failing brings it back tomorrow", () => {
  const first = ok(null, "recall", 0);
  assert.ok(!isDue(first, T0 + 0.5 * DAY) && isDue(first, T0 + DAY));
  const easy = ok(first, "recognise", 1);
  const hard = ok(first, "apply", 1);
  assert.ok(hard.stability > easy.stability && easy.stability > first.stability);
  const long = ok(hard, "apply", 4);
  const failed = bad(long, "apply", 12);
  assert.ok(isDue(failed, T0 + 13 * DAY));
  assert.ok(failed.stability < long.stability && failed.lapses === 1);
  const clean = ok(long, "apply", 12);
  const scarred = ok({ ...long, lapses: 4 }, "apply", 12);
  assert.ok(scarred.stability < clean.stability, "a concept that keeps failing is seen more often");
});

test("schedule: what was due is never due again right after a right answer", () => {
  const long = [0, 1, 3, 8, 20, 45].reduce((s, day) => ok(s, "apply", day), null);
  const failed = bad(long, "apply", 90);
  assert.ok(failed.stability > 4 && isDue(failed, T0 + 91 * DAY), "a strong memory that failed is asked the next day");
  const back = ok(failed, "recall", 91);
  assert.ok(!isDue(back, T0 + 92 * DAY));
  assert.equal(back.stability, failed.stability, "one day of waiting does not stretch the interval");
  const early = ok(back, "recall", 92);
  assert.equal(early.due, back.due, "practising before it is due does not move the date");
});

test("mastery: needs three weeks really waited, and changing the tense is not another context", () => {
  let s = ok(ok(null, "recall", 0, { ctx: "tenses" }), "apply", 0, { ctx: "register" });
  assert.equal(stateOf(s), "recognised");
  for (const [day, rung, ctx] of [[0, "recall", "home"], [0, "apply", "work"], [1, "produce", "writing"], [4, "apply", "home"], [13, "apply", "home"]]) s = ok(s, rung, day, { ctx });
  assert.ok(s.stability >= 21);
  assert.equal(stateOf(s), "usable", "the longest wait so far is nine days");
  assert.equal(stateOf(ok(s, "apply", 34)), "mastered");
});

test("mastery: a hinted answer is evidence of understanding, not of recall", () => {
  const s = ok(null, "recall", 0, { hinted: true });
  assert.equal(s.ev.recall, 0);
  assert.equal(s.ev.understand, 1);
});

test("review: the next rung is the weakest one, from recognition towards production", () => {
  assert.equal(weakestRung(null), "recognise");
  let s = ok(null, "recognise", 0);
  assert.equal(weakestRung(s), "understand");
  for (const r of ["understand", "recall", "apply"]) s = ok(s, r, 0);
  assert.equal(weakestRung(s), "produce");
});

test("mastery: keeps only the last few activities seen, to avoid repeating them", () => {
  let s = null;
  for (let i = 0; i < 9; i += 1) s = ok(s, "recall", i, { id: `a${i}` });
  assert.deepEqual(s.recent, ["a5", "a6", "a7", "a8"]);
});
