import test from "node:test";
import assert from "node:assert/strict";
import { splitSentences, alignSentences, cutClip } from "./align.mjs";

const w = (text, start, end) => ({ text: ` ${text}`, start, end });
const WORDS = [w("George", 0, 0.4), w("Washington", 0.4, 0.9), w("was", 0.9, 1.2), w("first.", 1.2, 1.6), w("He", 2, 2.1), w("served.", 2.1, 2.6)];

test("splitSentences keeps abbreviations inside a sentence", () => {
  assert.deepEqual(splitSentences("Mr. Smith left. He came back! Why?"), ["Mr. Smith left.", "He came back!", "Why?"]);
  assert.equal(splitSentences("The U.S. Constitution was written in 1787. It is short.").length, 2);
});

test("alignSentences maps each sentence to its word span", () => {
  assert.deepEqual(alignSentences(WORDS, ["George Washington was first.", "He served."]), [{ start: 0, end: 1.6 }, { start: 2, end: 2.6 }]);
});

test("alignSentences tolerates a misheard word", () => {
  const words = WORDS.map((x) => (x.text === " Washington" ? { ...x, text: " Washingtin" } : x));
  assert.deepEqual(alignSentences(words, ["George Washington was first.", "He served."]), [{ start: 0, end: 1.6 }, { start: 2, end: 2.6 }]);
});

test("alignSentences fails when the audio does not cover the sentence", () => {
  assert.throws(() => alignSentences(WORDS.slice(0, 2), ["George Washington was first.", "He served."]), /alignment failed at sentence 1/);
});

test("cutClip pads both sides", () => {
  assert.equal(cutClip(new Float32Array(16000), 16000, 0.5, 0.6).length, Math.round(0.4 * 16000));
});

test("the first sentence keeps leading words Whisper misheard", () => {
  const words = [w("Music", 0, 1), w("Shirlok", 1.2, 1.5), w("Washington", 1.5, 1.9), w("was", 1.9, 2.1), w("first", 2.1, 2.4), w("and", 2.4, 2.6), w("brave.", 2.6, 3)];
  assert.deepEqual(alignSentences(words, ["Sherlock Washington was first and brave."]), [{ start: 1.2, end: 3 }]);
});
