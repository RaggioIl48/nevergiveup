// Microphone recording for Shadowing, kept in memory only (never uploaded). iPhone Safari records audio/mp4.
export function createRecorder({
  getUserMedia = globalThis.navigator?.mediaDevices?.getUserMedia?.bind(globalThis.navigator.mediaDevices),
  MediaRecorderImpl = globalThis.MediaRecorder,
} = {}) {
  let stream = null;
  let recorder = null;
  let chunks = [];
  let generation = 0; // bumps on release(), so a permission granted after leaving is thrown away
  const live = () => stream?.getAudioTracks?.().some((t) => t.readyState === "live") ?? Boolean(stream);
  const stopStream = (s) => s?.getTracks().forEach((t) => t.stop());
  const rec = {
    supported: Boolean(getUserMedia && MediaRecorderImpl),
    recording: false,
    async start() {
      if (!rec.supported) throw new Error("unsupported");
      const mine = generation;
      // iOS ends the track on app switches or calls; a dead stream is replaced instead of reused.
      if (!live()) {
        stopStream(stream);
        stream = null;
        let fresh;
        try {
          fresh = await getUserMedia({ audio: true });
        } catch {
          throw new Error("mic-denied");
        }
        if (mine !== generation) { stopStream(fresh); throw new Error("released"); }
        stream = fresh;
      }
      try {
        const mimeType = MediaRecorderImpl.isTypeSupported?.("audio/mp4") ? "audio/mp4" : undefined;
        recorder = new MediaRecorderImpl(stream, mimeType ? { mimeType } : undefined);
        chunks = [];
        recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
        recorder.start();
      } catch {
        stopStream(stream);
        stream = null;
        recorder = null;
        throw new Error("mic-denied");
      }
      rec.recording = true;
    },
    stop() {
      if (!recorder || recorder.state === "inactive") {
        rec.recording = false;
        return Promise.resolve(null);
      }
      return new Promise((resolve) => {
        const type = recorder.mimeType;
        recorder.onstop = () => { rec.recording = false; resolve(chunks.length ? new Blob(chunks, { type }) : null); };
        recorder.stop();
      });
    },
    release() {
      generation += 1;
      if (recorder && recorder.state !== "inactive") { recorder.onstop = null; recorder.stop(); }
      stopStream(stream);
      stream = null;
      recorder = null;
      rec.recording = false;
    },
  };
  return rec;
}
