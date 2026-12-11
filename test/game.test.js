// The game feel of Digital Culture: medals, stars, the wheel and the grouped, medalled category tiles.
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";
import { CATEGORIES, GROUPS, groupOf } from "../content/digital/categories.js";
import { MEDALS, medalOf, medalName, nextMedal, starsFor, newMedals } from "../src/game/medals.js";

const { root } = installFakeDom({ fetch: async () => ({ ok: true, status: 200, json: async () => ({}) }) });
globalThis.matchMedia = () => ({ matches: true }); // no waiting for animations in a test
const { wheel, wedgePath, targetRotation, wedgeAt } = await import("../src/game/wheel.js");
const { categoryGrid } = await import("../src/views/digital.js");
const { mount } = await import("../src/dom.js");

test("medals: bronze, silver and gold come at 10, 30 and 60 questions known", () => {
  assert.deepEqual(MEDALS.map((m) => m.need), [10, 30, 60]);
  assert.deepEqual([0, 9, 10, 29, 30, 59, 60, 78].map(medalOf), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(medalName(0), "No medal yet");
  assert.equal(medalName(3), "Gold");
  assert.equal(nextMedal(12).name, "Silver");
  assert.equal(nextMedal(60), null);
});

test("stars: 3 from 90 %, 2 from 70 %, 1 from 40 %, and none for an empty round", () => {
  assert.deepEqual([[10, 10], [9, 10], [8, 10], [7, 10], [5, 10], [4, 10], [3, 10], [0, 10], [0, 0]].map(([c, t]) => starsFor(c, t)), [3, 3, 2, 2, 1, 1, 0, 0, 0]);
});

test("new medals: only the categories that went up a level are reported", () => {
  const before = [{ id: "music", right: 29 }, { id: "games", right: 12 }, { id: "ai", right: 0 }];
  const after = [{ id: "music", right: 31 }, { id: "games", right: 14 }, { id: "ai", right: 10 }];
  assert.deepEqual(newMedals(before, after), [{ id: "music", level: 2 }, { id: "ai", level: 1 }]);
  assert.deepEqual(newMedals(null, [{ id: "ai", right: 3 }]), []);
});

test("wheel: whatever wedge is chosen is the one under the pointer when it stops, even with the wheel turned before", () => {
  const n = CATEGORIES.length;
  for (const start of [0, 1234.5, -77]) {
    for (let i = 0; i < n; i += 1) for (const offset of [-0.4, 0, 0.4]) {
      const end = targetRotation(i, n, start, 4, offset);
      assert.ok(end - start >= 4 * 360, "it turns at least four times");
      assert.equal(wedgeAt(end, n), i, `wedge ${i} from ${start} with ${offset}`);
    }
  }
  assert.match(wedgePath(0, n), /^M 150 150 L 150\.00 10\.00 A 140 140 0 0 1 /);
});

test("wheel: one wedge for every category, a spin lands once and the button is free again", () => {
  const landed = [];
  const w = wheel({ categories: CATEGORIES, onLanded: (c) => landed.push(c.id) });
  mount(root, w.el);
  const wedges = root.all.filter((e) => String(e.attrs.class || "").startsWith("wedge "));
  assert.equal(wedges.length, CATEGORIES.length);
  assert.equal(wedges[0].attrs.class, `wedge cat-${CATEGORIES[0].id}`);
  const button = root.byClass("wheel-button")[0];
  w.spinTo(5);
  assert.deepEqual(landed, [CATEGORIES[5].id]);
  assert.equal(wedgeAt(w.rotation, CATEGORIES.length), 5);
  w.spinTo(6);
  assert.deepEqual(landed, [CATEGORIES[5].id, CATEGORIES[6].id]);
  assert.equal(button.disabled, false, "it can be spun again");
});

test("category grid: two worlds with their own headings, a medal on each category and the mix at the end", () => {
  const stats = { categories: CATEGORIES.map((c, i) => ({ id: c.id, total: 78, answered: 5, right: i === 0 ? 31 : 0 })) };
  const parts = categoryGrid(stats, "digital", () => {});
  mount(root, parts);
  assert.deepEqual(root.byClass("cat-group").map((e) => e.textContent), GROUPS.map(([, title]) => title));
  assert.equal(root.byClass("cat").length, CATEGORIES.length + 1);
  assert.equal(root.byClass("medal").length, CATEGORIES.length);
  assert.equal(root.byClass("medal-2").length, 1, "31 known is a silver medal");
  assert.ok(CATEGORIES.every((c) => groupOf(c) === "tech" || groupOf(c) === "pop"));
  assert.equal(CATEGORIES.filter((c) => groupOf(c) === "pop").length, 8);
  parts.mark("music");
  assert.deepEqual(root.byClass("cat").filter((t) => t.attrs["aria-pressed"] === "true").length, 1);
});

test("wheel: while it turns another spin is ignored, and it lands when the turn is over", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.matchMedia = () => ({ matches: false });
  try {
    const landed = [];
    const w = wheel({ categories: CATEGORIES, onLanded: (c) => landed.push(c.id) });
    mount(root, w.el);
    w.spinTo(2);
    w.spinTo(3);
    assert.deepEqual(landed, []);
    assert.equal(root.byClass("wheel-button")[0].disabled, true);
    mock.timers.tick(5000);
    assert.deepEqual(landed, [CATEGORIES[2].id]);
    assert.equal(root.byClass("wheel-button")[0].disabled, false);
  } finally {
    mock.timers.reset();
    globalThis.matchMedia = () => ({ matches: true });
  }
});

test("exercise: every option carries its index, and only a prompt that is not the default is custom", async () => {
  const { renderExercise } = await import("../src/exercises.js");
  const base = { kind: "choice", q: "Who acts in a film?", options: ["An actor", "A baker", "A driver"], a: 0 };
  const plain = renderExercise({ ...base, prompt: "Choose the correct answer" }, () => {});
  assert.match(plain.root.className, /kind-choice/);
  assert.doesNotMatch(plain.root.className, /custom/);
  assert.match(renderExercise({ ...base, prompt: "True or false?" }, () => {}).root.className, /custom/);
  const picks = plain.root.all.filter((e) => e.attrs && e.attrs["data-i"] !== undefined).map((e) => e.attrs["data-i"]).sort();
  assert.deepEqual(picks, ["0", "1", "2"], "the verdict can find the right option however they are shuffled");
});
