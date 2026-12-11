import test from "node:test";
import assert from "node:assert/strict";
import { createDictation } from "../src/dictation.js";

// Stands in for the browser recognizer behind listen(): the test decides when text and "end" arrive.
function browser({ refuseAfter = Infinity } = {}) {
  const sessions = [];
  const listen = (handlers) => {
    if (sessions.length >= refuseAfter) { handlers.onError("start-failed"); return null; }
    const s = { ...handlers, stopped: false, stop() { s.stopped = true; } };
    sessions.push(s);
    return s;
  };
  return { listen, sessions };
}
const start = (b, extra = {}) => {
  const seen = [];
  const d = createDictation({ listen: b.listen, onText: (t) => seen.push(t), settleMs: 20, ...extra });
  d.start();
  return { d, seen };
};

test("dictation: stop waits for the recognizer's final text", async () => {
  const b = browser();
  const { d, seen } = start(b);
  b.sessions[0].onText("I like cats end", { final: false });
  const stopped = d.stop();
  assert.equal(b.sessions[0].stopped, true);
  b.sessions[0].onText("I like cats and dogs", { final: true });
  b.sessions[0].onEnd();
  assert.deepEqual(await stopped, { final: true });
  assert.equal(seen.at(-1), "I like cats and dogs");
});

test("dictation: when the browser never confirms the text, it is reported as not final", async () => {
  const b = browser();
  const { d, seen } = start(b);
  b.sessions[0].onText("I like", { final: false });
  assert.deepEqual(await d.stop(), { final: false });
  b.sessions[0].onText("late text", { final: true });
  assert.equal(seen.at(-1), "I like", "late results must not overwrite the box");

  const b2 = browser();
  const second = start(b2);
  b2.sessions[0].onText("I like", { final: false });
  const stopped = second.d.stop();
  b2.sessions[0].onEnd();
  assert.deepEqual(await stopped, { final: false });
});

test("dictation: if the browser stops listening mid-answer it resumes and keeps what was said", async () => {
  const b = browser();
  const { d, seen } = start(b);
  b.sessions[0].onText("first part", { final: true });
  b.sessions[0].onEnd();
  assert.equal(b.sessions.length, 2);
  b.sessions[1].onText("second part", { final: true });
  assert.equal(seen.at(-1), "first part second part");
  const stopped = d.stop();
  b.sessions[1].onEnd();
  assert.deepEqual(await stopped, { final: true });
  assert.equal(b.sessions.length, 2);
});

test("dictation: a blocked microphone does not loop and leaves typed text ready to send; a refused restart is not final", async () => {
  const b = browser();
  const errors = [];
  const { d } = start(b, { onError: (e) => errors.push(e) });
  b.sessions[0].onError("not-allowed");
  b.sessions[0].onEnd();
  assert.equal(b.sessions.length, 1);
  assert.deepEqual(await d.stop(), { final: true });

  const refused = browser({ refuseAfter: 1 });
  const second = start(refused, { onError: (e) => errors.push(e) });
  refused.sessions[0].onText("first part", { final: true });
  refused.sessions[0].onEnd();
  assert.deepEqual(await second.d.stop(), { final: false });
  assert.deepEqual(errors, ["not-allowed", "start-failed"]);
});

test("dictation: cancel silences every later event", () => {
  const b = browser();
  const { d, seen } = start(b);
  d.cancel();
  b.sessions[0].onText("ghost", { final: true });
  b.sessions[0].onEnd();
  assert.deepEqual(seen, []);
  assert.equal(b.sessions.length, 1);
});

test("dictation: a recognizer that keeps ending without hearing anything is not restarted forever", () => {
  const b = browser();
  const errors = [];
  start(b, { onError: (e) => errors.push(e) });
  for (let i = 0; i < 50 && b.sessions[i]; i += 1) b.sessions[i].onEnd();
  assert.equal(b.sessions.length, 10);
  assert.deepEqual(errors, ["no-response"]);
});
