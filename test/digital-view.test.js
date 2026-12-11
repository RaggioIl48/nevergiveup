// Digital Culture screens: choosing a category, what comes after an answer and the list of missed questions.
import test from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";
import { bank, digitalIndex } from "../content/digital/bank.js";
import { CATEGORIES } from "../content/digital/categories.js";

let reply = {};
const sent = [];
const { root } = installFakeDom({ fetch: async (url, init) => { sent.push([String(url), init?.body && JSON.parse(init.body)]); return { ok: true, status: 200, json: async () => reply }; } });
const { categoryGrid, afterAnswer, missedView, dailyCard } = await import("../src/views/digital.js");
const { h, mount } = await import("../src/dom.js");

test("categories: the sixteen and the mix can be picked, and one is marked at a time", async () => {
  const picked = [];
  mount(root, categoryGrid({ categories: CATEGORIES.map((c) => ({ id: c.id, total: 80, answered: 4, right: 2 })) }, "digital", (id) => picked.push(id)));
  const tiles = root.byClass("cat");
  assert.equal(tiles.length, 17);
  await tiles[2].click();
  assert.deepEqual(picked, [CATEGORIES[2].id]);
  assert.equal(tiles.filter((t) => t.attrs["aria-pressed"] === "true").length, 1);
  assert.match(tiles[0].textContent, /2 of 80 known/);
});

test("after an answer: the words can be sent to the review once, and a question invites to speak", async () => {
  const q = { ...bank[0], words: [{ id: "w1", term: "device", es: "dispositivo", def: "a machine", example: "Use any device.", type: "word" }], ask: "What phone do you have?", es: "Ayuda." };
  const known = new Set();
  mount(root, afterAnswer(q, known));
  assert.match(root.textContent, /device.*dispositivo.*Use any device.*Your turn: What phone do you have\?/);
  const add = root.byClass("word-add")[0];
  await add.click();
  assert.deepEqual(sent.at(-1), ["/api/challenge/word", { id: "w1" }]);
  assert.ok(known.has("w1"));
  assert.match(add.textContent, /In your review/);
  mount(root, h("div", {}, afterAnswer(q, known)));
  assert.ok(root.byClass("word-add")[0].disabled, "the same word is not offered again");
});

test("missed questions: each one shows its answer and why, can be filtered, and opens a round", async () => {
  const one = (cat) => ({ ...[...digitalIndex.values()].find((q) => q.category === cat && q.kind === "choice"), topicName: "Topic" });
  const [a, b] = [one(CATEGORIES[0].id), one(CATEGORIES[1].id)];
  reply = { items: [a, b] };
  const rounds = [];
  await missedView(root, {}, (ctx, mode, category) => rounds.push([mode, category]));
  const list = root.byClass("missed")[0];
  assert.equal(list.children.length, 2);
  assert.ok(list.textContent.includes(a.why) && list.textContent.includes(a.options[a.a]));
  await root.byClass("chip-btn")[2].click();
  assert.equal(list.children.length, 1);
  await root.button("Try them again").click();
  assert.deepEqual(rounds, [["mistakes", b.category]]);
  reply = { items: [] };
  await missedView(root, {}, () => {});
  assert.match(root.textContent, /Nothing here/);
});

test("daily challenge: once it is done there is no play button", () => {
  mount(root, dailyCard({ done: true, correct: 6, total: 8, streak: 3 }, () => {}));
  assert.match(root.textContent, /6 of 8.*3 days in a row/);
  assert.equal(root.byTag("button").length, 0);
});
