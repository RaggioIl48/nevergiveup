// Microphone recording for Shadowing, kept in memory only (never uploaded). iPhone Safari records audio/mp4.
export function createRecorder({
  getUserMedia = globalThis.navigator?.mediaDevices?.getUserMedia?.bind(globalThis.navigator.mediaDevices),
  MediaRecorderImpl = globalThis.MediaRecorder,
} = {}) {
  let stream = null;
  let recorder = null;
  let chunks = [];
  const rec = {
    supported: Boolean(getUserMedia && MediaRecorderImpl),
    recording: false,
    async start() {
      if (!rec.supported) throw new Error("unsupported");
      try {
        stream ||= await getUserMedia({ audio: true });
      } catch {
        throw new Error("mic-denied");
      }
      const mimeType = MediaRecorderImpl.isTypeSupported?.("audio/mp4") ? "audio/mp4" : undefined;
      recorder = new MediaRecorderImpl(stream, mimeType ? { mimeType } : undefined);
      chunks = [];
      recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
      recorder.start();
      rec.recording = true;
    },
    stop() {
      if (!recorder || recorder.state === "inactive") return Promise.resolve(null);
      return new Promise((resolve) => {
        const type = recorder.mimeType;
        recorder.onstop = () => { rec.recording = false; resolve(chunks.length ? new Blob(chunks, { type }) : null); };
        recorder.stop();
      });
    },
    release() {
      if (recorder && recorder.state !== "inactive") { recorder.onstop = null; recorder.stop(); }
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      recorder = null;
      rec.recording = false;
    },
  };
  return rec;
}
