import test from "node:test";
import assert from "node:assert/strict";
import { scoreCase, verdict } from "../scripts/eval-coach.js";

const clean = { id: "B1-x", levels: ["A2", "B1"], errors: [], traps: ["it's cheaper"] };
const faulty = { id: "A2-x", levels: ["A1", "A2"], errors: ["he work", "depend of"], traps: [] };
const reply = (level, ...said) => ({ level, grammatical_errors: said.map((s) => ({ said: s, better: "x" })), optional_level_up: [] });

test("eval: any error on a correct answer is a false positive; wider or narrower quotes of a real error count as found", () => {
  assert.deepEqual(scoreCase(clean, reply("B1")), { falsePositives: [], found: 0, missed: [], levelOk: true, ruleOk: true });
  assert.deepEqual(scoreCase(clean, reply("B1", "it's cheaper")).falsePositives, ["it's cheaper"]);
  assert.deepEqual(scoreCase(faulty, reply("B1", "because he work every day", "depend")), { falsePositives: [], found: 2, missed: [], levelOk: false, ruleOk: true });
  assert.deepEqual(scoreCase(faulty, reply("A2", "he work")).missed, ["depend of"]);
});

test("eval: passes only with zero false positives, most real errors found, most levels in range and no failed calls", () => {
  const good = { falsePositives: [], found: 3, missed: [], levelOk: true };
  const ten = (...odd) => [...odd, ...Array(10 - odd.length).fill(good)];
  assert.equal(verdict(ten()).pass, true);
  assert.equal(verdict(ten({ ...good, levelOk: false })).pass, true);
  assert.equal(verdict(ten({ ...good, levelOk: false }, { ...good, levelOk: false })).pass, false);
  assert.equal(verdict(ten({ ...good, falsePositives: ["x"] })).pass, false);
  assert.equal(verdict([{ ...good, found: 2, missed: ["a"] }]).pass, false);
  assert.equal(verdict(ten({ failed: "down" })).pass, false);
  assert.equal(verdict([]).pass, false);
  assert.equal(verdict(ten({ ...good, ruleOk: false })).pass, false);
  const capped = { ...faulty, capped: true };
  assert.equal(scoreCase(capped, { ...reply("A2"), basic_grammar: { capped: true } }).ruleOk, true);
  assert.equal(scoreCase(capped, reply("A2")).ruleOk, false);
});
