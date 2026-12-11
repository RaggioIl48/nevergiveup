// The sounds of the game, made on the spot with Web Audio: no files to download. Off with one tap, and the choice is kept.
import { h } from "../dom.js";
import { icon } from "../icons.js";

const KEY = "game-sound-off";
export const muted = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const setMuted = (value) => { try { localStorage.setItem(KEY, value ? "1" : "0"); } catch { /* not kept */ } };

let context = null;
const audio = () => {
  if (context) return context;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return null;
  try { context = new Context(); } catch { return null; }
  return context;
};

// notes: [frequency, seconds from now, length]
function play(notes, type = "sine", volume = 0.1) {
  if (muted()) return;
  const ctx = audio();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") ctx.resume?.();
    for (const [freq, at, length] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + at;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length + 0.05);
    }
  } catch { /* a sound is never worth an error */ }
}

export const sfx = {
  correct: () => play([[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.22]]),
  wrong: () => play([[220, 0, 0.18], [165, 0.14, 0.26]], "triangle", 0.12),
  spin: () => play([[392, 0, 0.08], [494, 0.08, 0.08], [587, 0.16, 0.08], [784, 0.24, 0.16]], "square", 0.05),
  land: () => play([[660, 0, 0.12], [880, 0.1, 0.24]]),
  tick: () => play([[1200, 0, 0.03]], "square", 0.03),
  win: () => play([[523, 0, 0.14], [659, 0.14, 0.14], [784, 0.28, 0.14], [1047, 0.42, 0.4]]),
};

// A toggle for the sound, to put in a bar.
export function muteButton() {
  const draw = () => {
    const off = muted();
    button.replaceChildren(icon(off ? "VolumeX" : "Volume2", 22));
    button.setAttribute("aria-pressed", String(off));
    button.setAttribute("aria-label", off ? "Sound is off. Turn it on" : "Sound is on. Turn it off");
  };
  const button = h("button", { class: "icon-btn mute", type: "button", onClick: () => { setMuted(!muted()); draw(); } });
  draw();
  return button;
}
