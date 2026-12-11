import test from "node:test";
import assert from "node:assert/strict";
import { bank, rows, FORMATS } from "../content/digital/bank.js";
import { CATEGORIES, LEVELS } from "../content/digital/categories.js";
import { sources } from "../content/digital/sources.js";
import { digitalWords, digitalItems, digitalCards, wordByKey } from "../content/digital/words.js";
import { usesTarget, plain } from "../content/course/activities.js";
import { items, concepts, cardById } from "../content/course/index.js";
import { CATEGORIES as OLD, bankFor } from "../content/challenge.js";
import { grade, normalize } from "../content/grade.js";

const rightOf = (q) => (q.kind === "match" ? 0 : q.a);

test("digital bank: at least 600 questions, balanced over sixteen categories and six levels", () => {
  assert.ok(bank.length >= 600, String(bank.length));
  assert.equal(CATEGORIES.length, 16);
  for (const c of CATEGORIES) {
    const list = bank.filter((q) => q.category === c.id);
    assert.ok(list.length >= 75, `${c.id}: ${list.length}`);
    for (const l of LEVELS) assert.ok(list.filter((q) => q.cefr === l).length >= 8, `${c.id} ${l}`);
    for (const t of Object.keys(c.topics)) assert.ok(list.filter((q) => q.topic === t).length >= 3, `${c.id}: ${t}`);
    assert.ok(new Set(list.map((q) => q.format)).size >= 9, `${c.id}: formats`);
  }
  for (const f of Object.keys(FORMATS)) assert.ok(bank.filter((q) => q.format === f).length >= 20, f);
  for (const l of LEVELS) assert.ok(new Set(bank.filter((q) => q.cefr === l).map((q) => q.difficulty)).size >= 2, `${l}: knowledge difficulty is not the CEFR level`);
});

test("digital bank: every question is complete, gradable and explained", () => {
  for (const c of CATEGORIES) for (const [n, cefr, difficulty, format, topic, q, given, why, es, keys, extra] of rows[c.id]) {
    const at = `${c.id} ${n}`;
    assert.ok(Number.isInteger(n) && LEVELS.includes(cefr) && [1, 2, 3].includes(difficulty) && FORMATS[format] && c.topics[topic] && q.length > 8, at);
    assert.ok(why.length >= 20, `${at}: explanation`);
    if (["A1", "A2"].includes(cefr)) assert.ok(es.length > 10, `${at}: Spanish support`);
    assert.ok(keys.length >= 1 && keys.every((k) => wordByKey.has(k)), `${at}: ${keys}`);
    assert.ok(!extra?.src || sources[extra.src], `${at}: ${extra?.src}`);
    assert.equal(format === "gap", q.includes("___"), `${at}: blank`);
    assert.equal(format === "read", Boolean(extra?.text), `${at}: text`);
    if (format === "tf") assert.equal(typeof given, "boolean", at);
    else assert.equal(given.length, cefr === "A1" ? 3 : 4, `${at}: options`);
    if (format === "match") assert.ok(given.every((k) => wordByKey.has(k)), at);
  }
  for (const q of bank) {
    assert.ok(grade(q, rightOf(q)), q.id);
    assert.ok(!grade(q, rightOf(q) + 1), q.id);
    assert.ok(q.ask && q.topicName && q.words.length, q.id);
  }
});

test("digital bank: no duplicates, inside the bank or with the lessons", () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  const text = (q) => normalize(`${q.q} ${q.text || ""} ${q.kind === "match" ? q.pairs.map((p) => p[0]).sort().join(" ") : ""}`);
  assert.equal(new Set(bank.map(text)).size, bank.length);
  const bag = (q) => new Set(text(q).split(" ").filter((w) => w.length > 3));
  const choices = bank.filter((q) => q.kind !== "match").map((q) => [q, bag(q)]);
  for (let i = 0; i < choices.length; i += 1) for (let j = i + 1; j < choices.length; j += 1) {
    const [a, b] = [choices[i][1], choices[j][1]];
    if (a.size < 4 || b.size < 4) continue;
    const shared = [...a].filter((w) => b.has(w)).length;
    assert.ok(shared / (a.size + b.size - shared) < 0.6, `${choices[i][0].id} ~ ${choices[j][0].id}`);
  }
  const lessons = new Set(OLD.flatMap((c) => bankFor(c.id)).map((q) => normalize(q.q || "")));
  for (const q of bank.filter((x) => x.kind !== "match")) assert.ok(!lessons.has(normalize(q.q)), q.id);
});

test("digital bank: options are different from each other and their shape does not give the answer away", () => {
  const four = bank.filter((q) => q.options?.length >= 3);
  for (const q of four) {
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, q.options.length, q.id);
    assert.ok(!q.options.some((o) => /\b(all|none|both) of (the above|these)\b/i.test(o)), q.id);
  }
  // A learner who always picks the longest option, or always the same place, must not do much better than chance.
  const longest = four.filter((q) => q.options.every((o, i) => i === q.a || o.length < q.options[q.a].length)).length / four.length;
  assert.ok(longest < 0.4, `the right answer is the longest in ${Math.round(longest * 100)}%`);
  for (const l of LEVELS) {
    const list = four.filter((q) => q.cefr === l);
    const share = list.filter((q) => q.options.every((o, i) => i === q.a || o.length < q.options[q.a].length)).length / list.length;
    assert.ok(share < 0.5, `${l}: ${Math.round(share * 100)}%`);
  }
  for (let i = 0; i < 3; i += 1) assert.ok(four.filter((q) => q.a === i).length / four.length < 0.42, `place ${i}`);
  const tf = bank.filter((q) => q.format === "tf");
  const yes = tf.filter((q) => q.a === 0).length / tf.length;
  assert.ok(yes > 0.4 && yes < 0.6, `true in ${Math.round(yes * 100)}%`);
});

test("digital words: every one is a concept with review activities from recognising to producing", () => {
  assert.ok(digitalWords.length >= 150);
  for (const w of digitalWords) {
    assert.ok(concepts.get(w.id)?.digital, w.id);
    const own = digitalItems.filter((a) => a.concept === w.id);
    assert.deepEqual(own.map((a) => a.rung), ["recognise", "understand", "recall", "recall", "apply", "produce"], w.id);
    for (const a of own) {
      assert.equal(items.get(a.id), a);
      if (a.options) assert.equal(new Set(a.options.map(normalize)).size, 4, a.id);
      if (a.kind !== "produce") assert.ok(grade(a, typeof a.a === "number" ? a.a : a.a[0]), a.id);
    }
    for (const s of w.ex) assert.ok(usesTarget(plain(s), cardById(w.id)), `${w.id}: ${s}`);
  }
  const uses = (key, s) => usesTarget(s, cardById(`dw.${key}`));
  assert.ok(uses("website", "I like two websites about football") && uses("log-in", "She logged in yesterday") && uses("go-viral", "The song went viral in May") && uses("come-up-with-idea", "He came up with a great idea"));
  assert.ok(!uses("website", "I like two pages about football") && !uses("log-out", "She logged in and then went out"));
  assert.equal(digitalCards.length, digitalWords.length);
});

test("digital bank: words are taught where they appear, so a question never drops an unknown reference", () => {
  const used = new Set(bank.flatMap((q) => q.words.map((w) => w.id)));
  const never = digitalWords.filter((w) => !used.has(w.id)).map((w) => w.key);
  assert.deepEqual(never, []);
});
