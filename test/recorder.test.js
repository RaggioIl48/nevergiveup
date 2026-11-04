import test from "node:test";
import assert from "node:assert/strict";
import { createRecorder } from "../src/recorder.js";

function fakes({ deny = false } = {}) {
  const tracks = [{ stopped: false, stop() { this.stopped = true; } }, { stopped: false, stop() { this.stopped = true; } }];
  const stream = { getTracks: () => tracks };
  class FakeRecorder {
    static isTypeSupported(type) { return type === "audio/mp4"; }
    constructor(s, opts) { this.stream = s; this.mimeType = opts?.mimeType || "audio/webm"; this.state = "inactive"; }
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["voice"], { type: this.mimeType }) });
      this.onstop?.();
    }
  }
  const getUserMedia = async () => { if (deny) throw new Error("NotAllowedError"); return stream; };
  return { tracks, getUserMedia, MediaRecorderImpl: FakeRecorder };
}

test("recorder is unsupported without MediaRecorder", () => {
  assert.equal(createRecorder({ getUserMedia: async () => ({}), MediaRecorderImpl: undefined }).supported, false);
});

test("a denied microphone rejects with mic-denied", async () => {
  const f = fakes({ deny: true });
  await assert.rejects(createRecorder(f).start(), /mic-denied/);
});

test("start then stop resolves the recording blob in the supported type", async () => {
  const f = fakes();
  const rec = createRecorder(f);
  await rec.start();
  assert.equal(rec.recording, true);
  const blob = await rec.stop();
  assert.equal(rec.recording, false);
  assert.equal(blob.type, "audio/mp4");
  assert.equal(await blob.text(), "voice");
});

test("release stops every microphone track", async () => {
  const f = fakes();
  const rec = createRecorder(f);
  await rec.start();
  rec.release();
  assert.ok(f.tracks.every((t) => t.stopped));
  assert.equal(rec.recording, false);
});
