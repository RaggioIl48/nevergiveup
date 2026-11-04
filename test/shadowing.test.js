import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { shadowingItems, shadowingIndex, SHADOW_LEVELS, SHADOW_LICENCES, levelFor } from "../content/shadowing.js";

test("shadowing items are unique, credited and freely licensed", () => {
  assert.equal(shadowingIndex.size, shadowingItems.length);
  for (const item of shadowingItems) {
    assert.ok(SHADOW_LEVELS.includes(item.level), `${item.id} level`);
    assert.ok(SHADOW_LICENCES.includes(item.licence), `${item.id} licence ${item.licence}`);
    assert.ok(item.credit && item.sourceUrl.startsWith("https://"), `${item.id} credit`);
  }
});

test("stories have 4 to 8 sentences and sentence sets have 8", () => {
  for (const item of shadowingItems) {
    const n = item.sentences.length;
    if (item.kind === "story") assert.ok(n >= 4 && n <= 8, `${item.id} has ${n}`);
    else assert.equal(n, 8, item.id);
  }
});

test("every sentence clip exists", () => {
  for (const item of shadowingItems) for (const s of item.sentences) assert.ok(existsSync(`public/audio/shadow/${s.file}`), s.file);
});

test("each level has at least six items", () => {
  for (const level of SHADOW_LEVELS) assert.ok(shadowingItems.filter((i) => i.level === level).length >= 6, level);
});

test("levelFor maps the learner's level to a shadowing level", () => {
  assert.equal(levelFor("A1"), "A2");
  assert.equal(levelFor("B1+"), "B1");
  assert.equal(levelFor("B2+"), "B2");
  assert.equal(levelFor(null), "A2");
});

test("Tatoeba credits say the audio was trimmed and credit the sentence text", () => {
  for (const item of shadowingItems.filter((i) => i.kind === "sentences")) {
    assert.match(item.credit, /trimmed/, item.id);
    assert.match(item.credit, /Text: Tatoeba \(CC BY 2\.0 FR\)/, item.id);
  }
});
