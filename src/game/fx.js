// Small effects for the game: floating points, confetti, a count-up and a short vibration.
// Every one of them is skipped, or finishes at once, when the learner asks for less motion.
import { h } from "../dom.js";

export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const clear = (el, ms) => setTimeout(() => el.remove?.(), ms);

// "+10" that rises from the middle of the host and fades.
export function floatText(host, text, kind = "gain") {
  if (!host || calm()) return null;
  const el = h("span", { class: `float float-${kind}`, "aria-hidden": "true" }, text);
  host.append(el);
  clear(el, 1100);
  return el;
}

// A burst of at most `count` pieces. The positions are drawn once and animated by CSS.
export function confetti(host, count = 48) {
  if (!host || calm()) return null;
  const colors = ["#ffc53d", "#ff6f91", "#4cc3fb", "#7ad83a", "#d29bff", "#fb923c"];
  const n = Math.min(60, count);
  const burst = h("div", { class: "confetti", "aria-hidden": "true" }, Array.from({ length: n }, (_, i) =>
    h("i", { style: `--x:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * 0.6).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--c:${colors[i % colors.length]}` })));
  host.append(burst);
  clear(burst, 2600);
  return burst;
}

// Counts a number up in its element. With reduced motion it shows the end at once.
export function countUp(el, to, ms = 900) {
  el.textContent = String(to);
  if (calm() || typeof requestAnimationFrame !== "function" || to <= 0) return;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}

export const buzz = (ms = 60) => { try { navigator.vibrate?.(ms); } catch { /* not every phone can */ } };
