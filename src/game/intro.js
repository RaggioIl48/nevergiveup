// The card before a round: which category, which kind of round, and a 3-2-1. It resolves true when the round
// should start and false when the learner left, so nothing starts behind another screen.
import { h, mount } from "../dom.js";
import { icon } from "../icons.js";
import { calm } from "./fx.js";
import { sfx } from "./sound.js";

export function intro(root, { category, name, picture, mode, note }) {
  return new Promise((resolve) => {
    let timer = null;
    let over = false;
    const end = (go) => {
      if (over) return;
      over = true;
      clearInterval(timer);
      window.removeEventListener("hashchange", leave);
      resolve(go);
    };
    const leave = () => end(false);
    window.addEventListener("hashchange", leave);
    const count = h("p", { class: "intro-count", "aria-live": "polite" });
    const go = h("button", { class: "key key-primary wide", type: "button", onClick: () => end(true) }, calm() ? "Start" : "Skip the countdown");
    mount(root, h("main", { class: `intro-card arcade cat-${category}` },
      h("span", { class: "intro-icon" }, icon(picture, 54)),
      h("small", { class: "intro-mode" }, mode),
      h("h1", {}, name),
      note ? h("p", { class: "muted" }, note) : null,
      calm() ? null : count,
      h("div", { class: "stack" }, go, h("a", { class: "key key-quiet wide", href: "#/challenge" }, "Back"))));
    if (calm()) return;
    let n = 3;
    const tick = () => {
      count.textContent = n > 0 ? String(n) : "Go!";
      count.classList.remove("beat");
      void count.offsetWidth;
      count.classList.add("beat");
      sfx.tick();
      if (n < 0) return end(true);
      n -= 1;
    };
    tick();
    timer = setInterval(tick, 700);
  });
}
