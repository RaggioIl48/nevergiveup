// The level test screen against the real server: every kind of task, from the first part to the result.
import test from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";
import { openDb } from "../server/db.js";
import { createApp } from "../server/app.js";

const coach = {
  available: () => true,
  review: async () => ({ level: "B2", strengths: ["You gave reasons."], grammatical_errors: [] }),
  reviewWriting: async () => ({ level: "B2", strengths: [], fixes: [{ said: "I go", better: "I went", why: "Past time." }] }),
};
test.after(() => { server.closeAllConnections(); server.close(); });
const db = openDb(":memory:");
const server = await new Promise((resolve) => { const s = createApp(db, { inviteCode: "secret", distDir: "none", coach }).listen(0, () => resolve(s)); s.unref(); });
const real = globalThis.fetch;
// The pauses of the screen run fifty times faster.
const later = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms = 0, ...args) => later(fn, ms / 50, ...args);
let cookie = "";
const fetchApp = async (url, init = {}) => {
  const res = await real(`http://127.0.0.1:${server.address().port}${url}`, { ...init, headers: { ...init.headers, cookie } });
  if (res.headers.get("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
  return res;
};
// A voice that finishes at once and a microphone that hears whatever was said last.
let spoken = "";
const SAY = "I think working from home is better because you save a lot of time and you can organise your own day";
let say = null;
const speechSynthesis = { getVoices: () => [], cancel() {}, addEventListener() {}, speak: (u) => { spoken = u.text; setTimeout(() => u.onend?.(), 1); } };
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
class Recognition {
  start() { setTimeout(() => this.onresult({ results: [Object.assign([{ transcript: say ?? spoken, confidence: 0.9 }], { isFinal: true })] }), 1); }
  stop() { setTimeout(() => this.onend(), 1); }
  abort() {}
}
const { root, fire } = installFakeDom({ Recognition, speechSynthesis, fetch: fetchApp });
const stored = new Map();
Object.assign(globalThis.localStorage, { getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v), removeItem: (k) => stored.delete(k) });
const { placementView } = await import("../src/views/placement.js");
const ctx = { refresh: async () => {}, go() {} };
const until = async (look, what) => { for (let i = 0; i < 600; i++) { const x = look(); if (x) return x; await new Promise((r) => later(r, 5)); } assert.fail(`waited for: ${what}; on screen: ${root.textContent.slice(0, 300)}`); };
const button = (re) => root.byTag("button").find((b) => re.test(b.textContent) && !b.disabled && !b.hidden);
const press = async (re) => (await until(() => button(re), re)).click();

test("level test screen: the whole test, with a pause in the middle", { timeout: 60000 }, async () => {
  await fetchApp("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Ana", password: "abcdef", invite: "secret" }) });
  await placementView(root, ctx);
  await press(/^Start the test$/);
  const kinds = new Set();
  let paused = false;
  while (!/out of 6/.test(root.textContent)) {
    await press(/^(Start|Continue) this part$/);
    const part = root.byTag("small").find((s) => /^Part \d/.test(s.textContent)).textContent;
    while (root.textContent.includes(part) && !button(/this part$/)?.textContent.match(/^(Start|Continue)/)) {
      if (root.byClass("lt-gap").length) {
        kinds.add("words");
        const input = root.byClass("lt-gap")[0];
        input.value = "a";
        input.events.input[0]();
        if (!paused) {
          paused = true;
          fire("hashchange");
          await placementView(root, ctx);
          await press(/^Continue: part 1 of 9$/);
          await press(/^Continue this part$/);
          assert.equal(root.byClass("lt-gap")[0].attrs.value, "a", "what was written is still there");
        }
      }
      if (root.byClass("lt-bank").length) { kinds.add("build"); while (root.byClass("lt-bank")[0].children.length) await root.byClass("lt-bank")[0].children[0].click(); }
      if (root.byClass("lt-area").length) { kinds.add("text"); const area = root.byClass("lt-area")[0]; area.value = SAY; area.events.input[0](); }
      if (button(/^Play the recording$/)) { kinds.add("listen"); assert.ok(root.byClass("lt-after")[0].hidden, "the questions wait for the sound"); await press(/^Play the recording$/); }
      if (root.byClass("lt-dot").length) {
        kinds.add("speak");
        say = /Listen and repeat/.test(root.textContent) ? null : SAY;
        const now = root.byClass("lt-body")[0];
        await until(() => !root.byClass("lt-rec")[0].hidden, "the recording");
        await press(/^I have finished$/);
        await until(() => root.byClass("lt-body")[0] !== now, "the next task");
        continue;
      }
      const next = await until(() => button(/^(Next|Finish this part)$/), "the next button");
      for (const group of root.byClass("choices")) { kinds.add("choose"); await group.children[0].click(); assert.equal(group.children[0].attrs["aria-pressed"], "true"); }
      const now = root.byClass("lt-body")[0];
      await next.click();
      await until(() => root.byClass("lt-body")[0] !== now, "the next task");
    }
    await until(() => button(/^Start this part$/) || /out of 6/.test(root.textContent), "the next part");
  }
  assert.deepEqual([...kinds].sort(), ["build", "choose", "listen", "speak", "text", "words"]);
  const text = root.textContent;
  for (const name of ["Reading", "Listening", "Writing", "Speaking"]) assert.ok(text.includes(name));
  assert.match(text, /6 of 6 sentences repeated/);
  assert.match(text, /Your interview: B2/);
  assert.match(text, /not an official score/);
  assert.ok(!/provisional|Not measured|undefined|NaN/.test(text));
  assert.equal([...stored.keys()].length, 0, "no drafts are left behind");
  await placementView(root, ctx);
  assert.match(root.textContent, /Your last result/);
  assert.ok(!root.textContent.includes("5-minute check"), "the quick check cannot replace a full result");
});
