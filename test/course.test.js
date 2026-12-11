import test from "node:test";
import assert from "node:assert/strict";
import { grade, normalize } from "../content/grade.js";
import { units, lessons, lessonItems, items, itemsByConcept, concepts, cards, entryDetail, LEVELS, STAGES } from "../content/course/index.js";
import { variants, usesTarget, plain } from "../content/course/activities.js";
import { RUNGS } from "../content/course/mastery.js";
import { lessonBriefs } from "../content/lesson-briefs.js";
import { lessonOrder } from "../content/index.js";

const all = [...items.values()];
const SITUATIONS = new Set(cards.flatMap((c) => c.ex.map(([ctx]) => ctx)));
const perfect = (a) => ({ choice: a.a, listen: a.a, read: a.a, dialogue: a.a, fix: a.a, shadow: 1 }[a.kind] ?? a.a?.[0]);

test("variants: expands options, optional words and whole alternatives", () => {
  assert.deepEqual(variants("[He is|He's] here [now|]"), ["He is here now", "He is here", "He's here now", "He's here"]);
  assert.deepEqual(variants("It [was|is] late|We are late"), ["It was late", "It is late", "We are late"]);
});

test("course: every level from A1 to C2 has a finished unit, and every lesson teaches before it asks", () => {
  for (const level of LEVELS) assert.ok(units.some((u) => u.level === level), level);
  assert.deepEqual(units.map((u) => LEVELS.indexOf(u.level)), units.map((u) => LEVELS.indexOf(u.level)).toSorted((a, b) => a - b));
  for (const lesson of lessons.values()) {
    assert.ok(lesson.learn.length >= 1 && lesson.learn.every((p) => p.examples.length), `${lesson.id} explains with examples`);
    for (const s of STAGES.slice(1)) assert.ok(lesson.stages[s].length, `${lesson.id} ${s}`);
    const list = lessonItems(lesson);
    assert.ok(list.every(Boolean), `${lesson.id} has no holes`);
    assert.ok(list.length >= 10 && list.length <= 20, `${lesson.id}: ${list.length} activities`);
    assert.equal(new Set(list.map((a) => a.id)).size, list.length, `${lesson.id} repeats an activity`);
    assert.ok(new Set(list.map((a) => a.kind)).size >= 6, `${lesson.id} is not varied: ${[...new Set(list.map((a) => a.kind))]}`);
    assert.ok(list.filter((a) => a.kind === "choice").length <= list.length * 0.6, `${lesson.id} is mostly multiple choice`);
    assert.equal(lesson.stages.produce[0].kind, "produce");
  }
});

test("course: every activity is complete and its own key passes the grader", () => {
  for (const a of all) {
    assert.ok(concepts.has(a.concept), `${a.id} concept`);
    assert.ok(RUNGS.includes(a.rung) && a.ctx && a.skill, a.id);
    if (a.kind === "produce") { assert.ok(a.q && a.model, a.id); continue; }
    assert.ok(a.why, `${a.id} explains`);
    assert.ok(grade(a, perfect(a)), `${a.id} rejects its own key: ${JSON.stringify(a.a)}`);
    if (a.options) {
      assert.ok(a.a >= 0 && a.a < a.options.length, a.id);
      assert.equal(new Set(a.options.map((o) => normalize(o) || o)).size, a.options.length, `${a.id} repeats an option`);
    }
    if (a.kind === "fix") assert.ok(a.q.split(/\s+/)[a.a], `${a.id} marks a word`);
    if (a.kind === "order") assert.equal(normalize(a.q.split("/").join(" ")).split(" ").sort().join(" "), normalize(a.a[0]).split(" ").sort().join(" "), a.id);
    assert.doesNotMatch(JSON.stringify([a.q, a.a, a.options, a.say]), /[{}[\]]{2}|undefined|\{[a-z]/i, `${a.id} leaks markup`);
  }
});

test("phrasal verbs: several meanings are separate concepts, with their own context and no shared translation", () => {
  const takeOff = entryDetail("take-off");
  assert.ok(takeOff.senses.length >= 4);
  assert.ok(cards.filter((c) => c.type === "pv").length >= 30);
  for (const entry of new Set(cards.filter((c) => c.siblings > 1).map((c) => c.entry))) {
    const senses = cards.filter((c) => c.entry === entry);
    assert.equal(new Set(senses.map((s) => s.es)).size, senses.length, entry);
    for (const s of senses) assert.ok(items.has(`${s.id}#which`), `${s.id} asks to tell the meanings apart`);
  }
});

test("cards: three different contexts, a Spanish-speaker error, and activities that climb to free production", () => {
  for (const c of cards) {
    assert.equal(new Set(c.ex.map(([ctx]) => ctx)).size, 3, `${c.id} repeats a context`);
    assert.ok(c.ex.every(([, s]) => /\{.+\}/.test(s)), `${c.id} marks the target`);
    assert.ok(c.trap.length === 3 && c.not.length === 3 && c.ask, c.id);
    const list = itemsByConcept.get(c.id);
    assert.ok(new Set(list.map((a) => a.kind)).size >= 6, c.id);
    assert.deepEqual(RUNGS.filter((r) => !list.some((a) => a.rung === r)), [], `${c.id} misses a rung`);
    assert.ok(new Set(list.filter((a) => ["recall", "apply"].includes(a.rung) && SITUATIONS.has(a.ctx)).map((a) => a.ctx)).size >= 2, `${c.id} can reach "usable"`);
  }
});

test("cards: the wrong options of a gap never include the answer in another form", () => {
  for (const c of cards) {
    const gap = items.get(`${c.id}#gap`);
    const right = normalize(gap.options[gap.a]);
    for (const [i, o] of gap.options.entries()) if (i !== gap.a) assert.notEqual(normalize(o), right, gap.id);
  }
});

test("answers: no accepted sentence says the same adverb twice", () => {
  const once = ["please", "now", "suddenly", "eventually", "finally", "today", "really"];
  for (const a of all) for (const answer of Array.isArray(a.a) ? a.a : []) {
    const words = normalize(answer).split(" ");
    for (const w of once) assert.ok(words.filter((x) => x === w).length < 2, `${a.id}: ${answer}`);
    assert.ok(!(words.includes("still") && words.includes("yet")), `${a.id}: ${answer}`);
  }
});

test("word order: one sentence at a time, and a separable verb accepts both places for a noun", () => {
  for (const a of all.filter((x) => x.kind === "order")) {
    assert.doesNotMatch(a.a[0], /[.?!] /, a.id);
    for (const answer of a.a) assert.equal(normalize(answer).split(" ").sort().join(" "), normalize(a.a[0]).split(" ").sort().join(" "), a.id);
  }
  for (const [id, answer] of [
    ["take-off.remove", "The doctor asked me to take off my shirt."], ["take-off.imitate", "She can take off all our teachers."], ["turn-off.switch-off", "He turned off his phone during the film."],
    ["turn-up.volume", "I turned the volume up to hear the dialogue."], ["turn-down.volume", "Can you turn down the air conditioning?"], ["pick-up.lift", "She picked up the keys from the floor."],
    ["look-up.search", "I looked up the address on my phone."], ["bring-up.mention", "Please don't bring up politics at dinner."], ["let-down.disappoint", "We can't let down our customers."], ["give-up.habit", "My father gave smoking up last year."],
  ]) assert.ok(grade(items.get(`pv.${id}#order`), answer), id);
});

test("answers: other right answers are accepted and ungrammatical ones are not", () => {
  const accepts = [
    ["pv.break-down.machine#form", "broke down"], ["co.make-a-decision#form", "made a decision"], ["co.make-a-decision#word", "take"], ["co.make-a-mistake#form", "makes a mistake"], ["co.make-money#word", "earn"], ["co.make-money#form", "earn money"],
    ["ff.eventually#word", "finally"], ["ff.actually#translate", "I actually don't like coffee"], ["c1-nuance-1-9", "It seems you have misunderstood the question"], ["pv.find-out.discover#tense", "They found the truth out"],
    ["co.do-someone-a-favour#form", "do me a favor"], ["ff.realise#form", "realize"], ["pv.look-after.care#tense", "I looked after my neighbor's cat"], ["pv.take-up.hobby#formal", "She took up practicing yoga in March"],
    ["pv.take-off.time-off#translate", "I took 2 days off"], ["pv.get-over.recover#translate", "I haven't got over the break-up yet"], ["pv.work-out.exercise#translate", "I work out twice per week"], ["ex.its-up-to-you#translate", "It is up to you if we go by train"],
    ["id.hit-the-nail-on-the-head#form", "hit the nail on the head"], ["ex.as-far-as-i-know#translate", "As far as I know, he hasn't got a car"], ["id.get-cold-feet#translate", "On the last day he got cold feet"], ["pv.take-off.succeed#translate", "Last year his business took off"],
  ];
  for (const [id, answer] of accepts) assert.ok(grade(items.get(id), answer), `${id}: ${answer}`);
  for (const [id, answer] of [["pv.run-out-of.finish#formal", "We have ran out of money"], ["pv.run-out-of.finish#translate", "We have ran out of time"], ["pv.look-forward-to.anticipate#formal", "We are look forward to your reply"]]) assert.ok(!grade(items.get(id), answer), id);
});

test("usesTarget: finds the expression in any tense and split, and not when it is missing", () => {
  for (const c of cards) for (const [, s] of c.ex) assert.ok(usesTarget(plain(s), c), `${c.id}: ${s}`);
  const card = (id) => cards.find((c) => c.id === id);
  assert.ok(usesTarget("Yesterday I was taking my wet shoes off at the door", card("pv.take-off.remove")));
  assert.ok(usesTarget("She's been making a lot of progress lately", card("co.make-progress")));
  assert.ok(!usesTarget("I took my shoes to the shop", card("pv.take-off.remove")));
  assert.ok(!usesTarget("I did a lot of progress", card("co.make-progress")));
  assert.ok(usesTarget("My sister did me a big favor last week", card("co.do-someone-a-favour")));
  assert.ok(usesTarget("It was the best decision I have ever made", card("co.make-a-decision")));
  assert.ok(usesTarget("I only realized it the next morning", card("ff.realise")));
  assert.ok(usesTarget("My dad picked my brother and me up from school every day", card("pv.pick-up.collect")));
  assert.ok(usesTarget("People take their shoes and coats off at the door", card("pv.take-off.remove")));
  assert.ok(usesTarget("My grandmother brought my sister and me up in Lima", card("pv.bring-up.raise")));
  assert.ok(usesTarget("He let my sister and me down last weekend", card("pv.let-down.disappoint")));
  assert.ok(!usesTarget("The decision was hard because I made dinner late", card("co.make-a-decision")));
  assert.ok(!usesTarget("I take the bus and get off near my house", card("pv.take-off.remove")));
});

test("recycling: later lessons bring back concepts from the previous one in new activities", () => {
  for (const unit of units) unit.lessons.forEach((l, i) => {
    const lesson = lessons.get(l.id);
    const before = i && lessons.get(unit.lessons[i - 1].id);
    if (!before || !lesson.id.includes("phrasals")) return;
    const old = lesson.stages.recall.filter((a) => before.concepts.includes(a.concept));
    assert.ok(old.length >= 1, lesson.id);
  });
});

test("original lessons: each one has an explanation to read before the questions", () => {
  assert.deepEqual(Object.keys(lessonBriefs).sort(), [...lessonOrder].sort());
  for (const [id, b] of Object.entries(lessonBriefs)) assert.ok(b.goal && b.watch && b.points.length >= 2 && b.points.every((p) => p.length === 2), id);
});
