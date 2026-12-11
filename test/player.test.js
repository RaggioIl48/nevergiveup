import test from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";

installFakeDom({ fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }) });
const { lessonSource } = await import("../src/views/player.js");

const two = () => [{ id: "a" }, { id: "b" }];

test("a guided miss that is solved on the second try does not come back, and the first answer is the one that counts", () => {
  const source = lessonSource(two(), { guided: () => true });
  const first = source.next();
  assert.equal(source.guided(first), true);
  source.record(first, false, { response: "x", hinted: false });
  assert.equal(source.guided(first), false, "only one extra try");
  source.settle(first, true);
  const second = source.next();
  assert.equal(second.id, "b");
  source.record(second, true, { response: "y", hinted: true });
  assert.equal(source.next(), null);
  assert.equal(source.progress(), 1);
  assert.deepEqual(source.answers(), [{ id: "a", response: "x", hinted: false }, { id: "b", response: "y", hinted: true }]);
  assert.deepEqual(source.results(), [{ id: "a", ok: false }, { id: "b", ok: true }]);
});

test("a guided miss that is missed twice returns once at the end", () => {
  const source = lessonSource(two(), { guided: () => true, label: () => "Guided practice" });
  const first = source.next();
  source.record(first, false, { response: "x" });
  source.settle(first, false);
  source.record(source.next(), true, { response: "y" });
  const again = source.next();
  assert.equal(again.id, "a");
  assert.equal(source.label(again), "One more time");
  source.record(again, false, { response: "z" });
  assert.equal(source.next(), null);
  assert.equal(source.answers()[0].response, "x");
});
