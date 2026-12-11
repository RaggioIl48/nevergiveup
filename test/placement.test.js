import test from "node:test";
import assert from "node:assert/strict";
import { tasks, taskById, publicTask, MODULES, drawModule, marks, abilityOf, chance, roadFor, scoreTest, cleanAnswer } from "../content/placement/engine.js";
import { SCALE, toHalf, cefrOf, oldTotal } from "../content/placement/scale.js";

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const perfect = (t) => (t.type === "reply" ? t.a : t.questions ? t.questions.map((q) => q.a) : t.type === "words" ? t.missing : t.type === "build" ? t.pieces : t.type === "repeat" ? t.script[0].text : t.type === "interview" ? { text: "x", seconds: 9 } : "text");

// Somebody who answers each question with the probability that the model gives to their ability.
function simulate(ability, random) {
  const state = { modules: {}, answers: {} };
  for (const { id } of MODULES) {
    state.modules[id] = drawModule(id, state, { random });
    for (const taskId of state.modules[id]) {
      const t = taskById.get(taskId);
      const key = perfect(t);
      const hit = (guess) => random() < chance(ability, { level: t.level, guess });
      if (t.type === "reply") state.answers[taskId] = hit(0.25) ? key : (key + 1) % 4;
      else if (t.questions) state.answers[taskId] = key.map((a) => (hit(0.25) ? a : (a + 1) % 4));
      else if (t.type === "words") state.answers[taskId] = key.map((a) => (hit(0.03) ? a : "zz"));
      else if (t.type === "build" || t.type === "repeat") state.answers[taskId] = hit(0.03) ? key : t.type === "build" ? [] : "nothing like it";
    }
  }
  return state;
}

test("level test scale: half points, CEFR and the old totals as ETS publishes them", () => {
  assert.deepEqual([5.125, 5.25, 0.2, 7].map(toHalf), [5, 5.5, 1, 6]);
  assert.deepEqual([6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map(cefrOf), ["C2", "C1", "C1", "B2", "B2", "B1", "B1", "A2", "A2", "A1", "A1"]);
  assert.deepEqual([oldTotal(6), oldTotal(5), oldTotal(1)], [[114, 120], [95, 106], [0, 11]]);
  assert.equal(SCALE.length, 11);
});

test("level test bank: complete, without repeated ids and without clues in the options", () => {
  assert.equal(taskById.size, tasks.length);
  const questions = tasks.flatMap((t) => (t.type === "reply" ? [t] : t.questions || []));
  assert.ok(questions.length >= 120, `${questions.length} questions`);
  for (const q of questions) {
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4, q.q || q.id);
    assert.ok(q.a >= 0 && q.a < 4);
  }
  const longest = questions.filter((q) => q.options.every((o, i) => i === q.a || o.length < q.options[q.a].length)).length;
  assert.ok(longest / questions.length < 0.35, `the right option is the longest in ${Math.round((longest / questions.length) * 100)}%`);
  for (let i = 0; i < 4; i += 1) assert.ok(questions.filter((q) => q.a === i).length / questions.length > 0.15, `position ${i}`);
  for (const t of tasks.filter((x) => x.type === "words")) {
    assert.ok(t.missing.length >= 7 && t.missing.length <= 9, t.id);
    for (const gap of t.text.matchAll(/(\S*)\[/g)) assert.match(gap[1], /^[A-Za-z']+$/, `${t.id} ${gap[0]}`);
  }
});

test("level test: the browser never receives an answer", () => {
  for (const t of tasks) {
    const shown = publicTask(t.id);
    for (const key of ["a", "also", "missing"]) assert.ok(!(key in shown), `${t.id} ${key}`);
    for (const q of shown.questions || []) assert.deepEqual(Object.keys(q), ["q", "options"]);
    if (t.type === "words") assert.ok(!/\[[a-z]/.test(shown.text));
    if (t.type === "build") assert.notDeepEqual(shown.pieces, t.pieces, t.id);
  }
});

test("level test: the second part depends on the first, and nothing is repeated", () => {
  const first = { modules: {}, answers: {} };
  first.modules.reading1 = drawModule("reading1", first, { random: rng(1) });
  const weak = { modules: { ...first.modules }, answers: {} };
  const strong = { modules: { ...first.modules }, answers: Object.fromEntries(first.modules.reading1.map((id) => [id, perfect(taskById.get(id))])) };
  const levels = (s) => drawModule("reading2", s, { random: rng(2) }).map((id) => taskById.get(id).level);
  assert.ok(levels(weak).includes("A1") && !levels(weak).includes("C1"));
  assert.ok(levels(strong).includes("C2") && !levels(strong).includes("A1"));
  for (let seed = 1; seed < 40; seed += 1) {
    const all = Object.values(simulate(1 + (seed % 6), rng(seed)).modules).flat();
    assert.equal(new Set(all).size, all.length);
  }
  const a = simulate(3.5, rng(5));
  const seen = new Set(Object.values(a.modules).flat());
  const again = drawModule("reading1", { modules: {}, answers: {} }, { seen, random: rng(6) });
  assert.ok(again.every((id) => !seen.has(id)), "a second test brings other tasks");
});

test("level test: it recovers the level of simulated learners", () => {
  const random = rng(99);
  const rows = [];
  for (const ability of [1.25, 2.25, 3.25, 4.25, 5.25, 6]) {
    let near = 0, bias = 0;
    const n = 150;
    for (let i = 0; i < n; i += 1) {
      const { sections } = scoreTest(simulate(ability, random));
      for (const s of [sections.reading, sections.listening]) { bias += (s.score - ability) / (2 * n); if (Math.abs(s.score - ability) <= 0.75) near += 1 / (2 * n); }
    }
    rows.push([ability, near.toFixed(2), bias.toFixed(2)]);
    assert.ok(near >= 0.85, `ability ${ability}: ${near.toFixed(2)} within 0.75 (${bias.toFixed(2)} bias)`);
    assert.ok(Math.abs(bias) < 0.35, `ability ${ability}: bias ${bias.toFixed(2)}`);
  }
  if (process.env.SHOW) console.table(rows);
});

test("level test: the ends of the scale can be reached, and guessing does not raise the level", () => {
  const run = (fill) => {
    const state = { modules: {}, answers: {} };
    for (const { id } of MODULES) {
      state.modules[id] = drawModule(id, state, { random: rng(3) });
      for (const t of state.modules[id]) state.answers[t] = fill(taskById.get(t));
    }
    return state;
  };
  const top = scoreTest(run(perfect), { writing2: { level: "B2+" }, writing3: { level: "B2+" }, speaking2: { level: "C2" } });
  assert.deepEqual([top.sections.reading.score, top.sections.listening.score, top.sections.speaking.score], [6, 6, 6]);
  assert.equal(top.provisional, false);
  const none = scoreTest(run(() => null));
  assert.deepEqual([none.score, none.cefr], [1, "A1"]);
  const random = rng(7);
  let total = 0;
  for (let i = 0; i < 60; i += 1) total += scoreTest(run((t) => (t.type === "reply" ? Math.floor(random() * 4) : t.questions ? t.questions.map(() => Math.floor(random() * 4)) : null))).sections.reading.score / 60;
  assert.ok(total < 1.8, `random answers score ${total.toFixed(2)}`);
});

test("level test: what was not measured is said, never invented", () => {
  const state = simulate(4.25, rng(11));
  const partial = scoreTest(state);
  assert.deepEqual(partial.sections.writing.missing, ["writing2", "writing3"]);
  assert.deepEqual(partial.sections.speaking.missing, ["speaking2"]);
  assert.equal(partial.provisional, true);
  // Producing weighs more than building sentences or repeating them.
  const low = scoreTest(state, { writing2: { level: "A2" }, writing3: { level: "A2" }, speaking2: { level: "A2" } });
  assert.ok(low.sections.writing.score <= 3 && low.sections.speaking.score <= 3, JSON.stringify(low.sections));
  delete state.modules.speaking1; delete state.modules.speaking2; delete state.modules.listening2;
  const less = scoreTest(state);
  assert.equal(less.sections.speaking, null);
  assert.equal(less.sections.listening, null);
  assert.equal(less.score, toHalf((less.sections.reading.score + less.sections.writing.score) / 2));
});

test("level test: marking accepts other right orders and small slips of the recogniser", () => {
  const one = (id, answer) => marks([id], { [id]: answer })[0].ok;
  assert.equal(one("wb.a2-2", ["We", "went", "by car", "to", "the beach"]), 1);
  assert.equal(one("wb.a2-2", ["We", "to", "the beach", "went", "by car"]), 0);
  assert.equal(one("sr.1-5", "although the tickets were expensive the concert sold out with a few hours"), 1);
  assert.ok(one("sr.1-5", "although the tickets were expensive the concert") < 0.5);
  assert.equal(marks(["rw.a2-1"], { "rw.a2-1": [" ITAL ", "ly"] }).filter((m) => m.ok).length, 2);
  assert.deepEqual(cleanAnswer(taskById.get("rd.a1-1"), ["1", 2]), [null, 2]);
  assert.equal(cleanAnswer(taskById.get("we.1"), { x: 1 }), "");
  assert.equal(roadFor(abilityOf([]).mean), "mid");
});

test("a part that nobody read never scores above what a reading could give", () => {
  const state = { modules: {}, answers: {} };
  for (const m of MODULES) {
    state.modules[m.id] = drawModule(m.id, state, {});
    for (const t of state.modules[m.id].map((id) => taskById.get(id))) state.answers[t.id] = t.type === "reply" ? t.a : t.questions ? t.questions.map((q) => q.a) : t.type === "words" ? t.missing : t.type === "build" ? t.pieces : t.type === "repeat" ? t.script[0].text : "";
  }
  const alone = scoreTest(state, {});
  const read = scoreTest(state, { writing2: { level: "B2" }, writing3: { level: "B2" }, speaking2: { level: "C2" } });
  assert.ok(alone.score <= read.score, `${alone.score} > ${read.score}`);
  assert.ok(alone.sections.writing.score <= 4.5 && alone.sections.speaking.score <= 4.5);
});

test("build a sentence: every natural order of the pieces is accepted", () => {
  const ok = (q, order) => {
    const t = [...tasks].find((s) => s.q === q);
    return marks([t.id], { [t.id]: order.split("|") })[0].ok;
  };
  assert.equal(ok("Are you coming to the party?", "I'll|come|early|if|I|finish|work"), 1);
  assert.equal(ok("Are you coming to the party?", "if|I|finish|work|I'll|come|early"), 1);
  assert.equal(ok("What is the rule about visitors?", "they|should|be|left|alone|Under|no|circumstances"), 1);
  assert.equal(ok("How did the garden party go?", "Had|it|stayed|dry,|it|would|have|been|perfect"), 1);
});
