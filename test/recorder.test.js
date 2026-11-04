import test from "node:test";
import assert from "node:assert/strict";
import { createRecorder } from "../src/recorder.js";

function fakes({ deny = false } = {}) {
  const tracks = [{ stopped: false, stop() { this.stopped = true; } }, { stopped: false, stop() { this.stopped = true; } }];
  const stream = { getTracks: () => tracks };
  class FakeRecorder {
    static isTypeSupported(type) { return type === "audio/mp4"; }
    constructor(s, opts) { FakeRecorder.last = this; this.stream = s; this.mimeType = opts?.mimeType || "audio/webm"; this.state = "inactive"; }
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

function liveFakes() {
  const streams = [];
  const getUserMedia = async () => {
    const tracks = [{ readyState: "live", stop() { this.readyState = "ended"; } }];
    const stream = { getTracks: () => tracks, getAudioTracks: () => tracks };
    streams.push(stream);
    return stream;
  };
  return { streams, getUserMedia, MediaRecorderImpl: fakes().MediaRecorderImpl };
}

test("a microphone stream that ended is replaced on the next take", async () => {
  const f = liveFakes();
  const rec = createRecorder(f);
  await rec.start();
  await rec.stop();
  f.streams[0].getTracks()[0].stop(); // iOS ended the track (app switch, call)
  await rec.start();
  assert.equal(f.streams.length, 2);
});

test("release while the permission prompt is open stops the stream when it arrives", async () => {
  let grant;
  const tracks = [{ stopped: false, readyState: "live", stop() { this.stopped = true; } }];
  const getUserMedia = () => new Promise((r) => { grant = () => r({ getTracks: () => tracks, getAudioTracks: () => tracks }); });
  const rec = createRecorder({ getUserMedia, MediaRecorderImpl: fakes().MediaRecorderImpl });
  const started = rec.start();
  rec.release();
  grant();
  await assert.rejects(started, /released/);
  assert.equal(tracks[0].stopped, true);
  assert.equal(rec.recording, false);
});

test("a recorder that stopped by itself can record again", async () => {
  const f = fakes();
  const rec = createRecorder(f);
  await rec.start();
  f.MediaRecorderImpl.last.state = "inactive"; // the browser ended it (error, track ended)
  assert.equal(await rec.stop(), null);
  assert.equal(rec.recording, false);
});
