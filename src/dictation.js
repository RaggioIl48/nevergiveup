// Keeps one spoken answer together on top of listen(). Browsers end recognition by themselves after a pause and
// deliver the corrected ("final") text only after stop(), so this resumes when needed and waits for that text.
const MAX_SILENT = 10;

export function createDictation({ listen, onText, onConfidence, onError, settleMs = 2500 }) {
  let recognizer = null;
  let session = 0; // bumps whenever a recognizer is replaced or abandoned, so its late events are ignored
  let listening = false;
  let broken = false;
  let heard = false;
  let silent = 0; // recognizers in a row that ended without any text
  let confirmed = true;
  let done = "";
  let current = { text: "", final: true };
  let settle = null;
  const joined = () => [done, current.text.trim()].filter(Boolean).join(" ");

  const closeSegment = () => {
    done = joined();
    if (!current.final) confirmed = false;
    current = { text: "", final: true };
  };

  const open = () => {
    const mine = (session += 1);
    const guard = (fn) => (...args) => { if (mine === session) fn(...args); };
    recognizer = listen({
      continuous: true,
      onText: guard((text, { final }) => { heard = true; current = { text, final }; onText(joined()); }),
      onConfidence: guard((values) => onConfidence?.(values)),
      onError: guard((reason) => { broken = true; onError?.(reason); }),
      onEnd: guard(() => {
        recognizer = null;
        silent = current.text ? 0 : silent + 1;
        closeSegment();
        if (settle) return settle();
        if (!listening || broken) return;
        if (silent < MAX_SILENT) return open();
        broken = true;
        onError?.("no-response");
      }),
    });
  };

  return {
    start() { listening = true; open(); },
    // Resolves once the recognizer has finished. final is false when some of the text was never confirmed.
    async stop() {
      listening = false;
      if (recognizer) {
        let timer;
        await new Promise((resolve) => { settle = resolve; timer = setTimeout(resolve, settleMs); recognizer.stop(); });
        clearTimeout(timer);
        if (recognizer) { closeSegment(); confirmed = false; }
      }
      session += 1;
      // With a blocked microphone nothing was heard, so whatever is in the box was typed by the learner.
      return { final: confirmed && (!broken || !heard) };
    },
    cancel() {
      listening = false;
      session += 1;
      recognizer?.stop();
      recognizer = null;
    },
  };
}
