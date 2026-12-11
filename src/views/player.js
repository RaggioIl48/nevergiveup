import { h } from "../dom.js";
import { icon } from "../icons.js";
import { renderExercise, correctText } from "../exercises.js";
import { grade } from "../../content/grade.js";
import { stopSpeaking } from "../audio.js";
import { scene } from "../mascot.js";
export { diagnosticSource } from "../../content/diagnostic-source.js";

// source: { next(lastOk, lastEx) -> exercise|null, progress() -> 0..1, record(ex, ok, { response, hinted }) }
// Optional: source.label(ex) names the stage; source.guided(ex) allows a second try with a hint before the answer.
// arcade: game rhythm. A choice is answered with one tap and the verdict shows on the options themselves; a right answer moves on by itself.
// shell: extra classes for the player. header: an extra row under the progress bar. extra(ex, ok): more to read after the explanation. onShow / onCheck follow each question. Returns { finish } to end early.
const TAP = new Set(["choice", "read", "listen", "dialogue"]); // answered with one tap in an arcade round
const AUTO_MS = 1100;

export function runPlayer({ root, source, quiet = false, hints = true, header = null, extra = null, shell = "", arcade = false, onShow, onCheck, onExit, onFinish }) {
  let current = null;
  let auto = null;
  const taps = () => arcade && TAP.has(current?.kind);
  let view = null;
  let checked = false;
  let finished = false;
  let hinted = 0;
  let tries = 0;
  const bar = h("div", { class: "progress-fill" });
  const track = h("div", { class: "progress-track", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" }, bar);
  const stage = h("div", { class: "stage" });
  const action = h("div", { class: "action-bar" });
  const close = h("button", { class: "icon-btn", type: "button", "aria-label": "Exit lesson", onClick: () => { clearTimeout(auto); stopSpeaking(); onExit(); } }, icon("X", 24));
  const frame = h("div", { class: `player ${shell}`.trim() }, h("header", { class: "player-top" }, close, track), ...(header ? [header] : []), stage, action);
  root.replaceChildren(frame);

  const setProgress = () => {
    const pct = Math.round(source.progress() * 100);
    bar.style.width = `${pct}%`;
    track.setAttribute("aria-valuenow", String(pct));
  };

  const show = (ex) => {
    current = ex;
    checked = false;
    hinted = 0;
    tries = 0;
    showCheck();
    view = renderExercise(ex, (ready) => {
      if (taps()) { if (ready) check(); return; }
      const btn = action.querySelector(".check");
      if (btn) btn.disabled = !ready;
    });
    const label = source.label?.(ex);
    stage.replaceChildren(...[label ? h("p", { class: "stage-label" }, label) : null, view.root, hintBox].filter(Boolean));
    view.api.focus?.();
    setProgress();
    stage.scrollTop = 0;
    onShow?.(ex);
  };

  const hintBox = h("div", { class: "hints", "aria-live": "polite" });
  const giveHint = () => {
    const list = current.hints || [];
    if (hinted >= list.length) return;
    hintBox.append(h("p", { class: "tip-box" }, h("b", {}, "Hint: "), list[hinted]));
    hinted += 1;
    hintBox.lastChild.scrollIntoView?.({ block: "nearest" });
    showCheck(view?.api.value != null);
  };
  const showCheck = (ready = false) => {
    if (!ready && !tries && !hinted) hintBox.replaceChildren();
    if (taps()) { action.className = "action-bar tap"; action.replaceChildren(); return; }
    const more = hints && !quiet && (current.hints?.length || 0) > hinted;
    const checkBtn = h("button", { class: "key key-primary wide check", type: "button", disabled: !ready, onClick: check }, quiet ? "Continue" : arcade ? "Lock in" : "Check");
    action.className = "action-bar";
    action.replaceChildren(...[checkBtn, more ? h("button", { class: "link hint-btn", type: "button", onClick: giveHint }, icon("Info", 18), hinted ? "Another hint" : "Give me a hint") : null].filter(Boolean));
  };

  const advance = (ok) => {
    if (finished || frame.isConnected === false) return; // a timer from a screen the player has already left
    clearTimeout(auto);
    stopSpeaking();
    const next = source.next(ok, current);
    if (next) show(next);
    else {
      finished = true;
      action.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      setProgress();
      onFinish();
    }
  };

  const check = () => {
    if (checked || finished) return;
    const ok = grade(current, view.api.value);
    // Guided practice: the first miss gives a hint and another chance. Only the first answer counts.
    if (!ok && !tries && source.guided?.(current)) {
      source.record(current, false, { response: view.api.value, hinted: hinted > 0 });
      tries = 1;
      hintBox.append(h("p", { class: "try-again" }, icon("RotateCcw", 18), "Not yet. Look again and try once more."));
      if ((current.hints || []).length > hinted) giveHint(); else showCheck(true);
      return;
    }
    checked = true;
    if (tries) source.settle?.(current, ok);
    else source.record(current, ok, { response: view.api.value, hinted: hinted > 0 });
    onCheck?.(ok, current);
    if (quiet) return advance(ok);
    if (arcade) return flash(ok);
    const answer = ok ? null : correctText(current);
    action.className = `action-bar feedback ${ok ? "good" : "bad"}`;
    const more = extra?.(current, ok);
    action.classList.toggle("long", Boolean(more));
    const head = h("div", { class: "feedback-head" }, icon(ok ? "Check" : "X", 28), h("strong", {}, ok ? "Correct" : "Almost"), scene(ok ? "bonk" : "taunt", { small: true }));
    const parts = [
      answer ? h("p", { class: "feedback-answer" }, "Answer: ", h("b", {}, answer)) : null,
      current.why ? h("p", { class: "feedback-why" }, current.why) : null,
      current.script ? h("details", { class: "script", open: !ok }, h("summary", {}, "Read the conversation"), h("ul", {}, current.script.map((l) => h("li", {}, h("b", {}, `${l.who}: `), l.text)))) : null,
      more,
    ].filter(Boolean);
    // Only the text scrolls: the mascots and the button stay in sight, and nothing cuts them.
    action.replaceChildren(head, h("div", { class: "feedback-body", tabindex: more ? "0" : null, role: "region", "aria-label": "Explanation" }, parts),
      h("button", { class: "key wide " + (ok ? "key-good" : "key-bad"), type: "button", autofocus: true, onClick: () => advance(ok) }, "Continue"));
    action.querySelector(".key").focus();
  };

  // Arcade feedback: the verdict sits on the options, a line says why, and a right answer moves on alone.
  const flash = (ok) => {
    const tap = TAP.has(current.kind);
    if (tap) view.root.querySelectorAll(".choices .choice").forEach((b) => {
      b.disabled = true;
      if (Number(b.dataset.i) === current.a) b.classList.add("correct");
      else if (b.classList.contains("selected")) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    const answer = ok || tap ? null : correctText(current);
    action.className = `action-bar flash ${ok ? "good" : "bad"}`;
    const go = () => advance(ok);
    action.replaceChildren(...[
      h("div", { class: "flash-head" }, icon(ok ? "Check" : "X", 26), h("strong", {}, ok ? "Correct" : "Almost")),
      answer ? h("p", { class: "flash-answer" }, "Answer: ", h("b", {}, answer)) : null,
      current.why ? h("p", { class: "flash-why" }, current.why) : null,
      ok && tap ? null : h("button", { class: "key wide " + (ok ? "key-good" : "key-bad"), type: "button", onClick: go }, "Continue"),
    ].filter(Boolean));
    if (ok && tap) auto = setTimeout(go, AUTO_MS);
    else action.querySelector(".key")?.focus({ preventScroll: true });
  };

  root.onkeydown = (event) => {
    // Desktop: 1 to 4 or A to D pick an option.
    if (arcade && !checked && TAP.has(current?.kind) && /^[1-4a-dA-D]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const n = /\d/.test(event.key) ? Number(event.key) - 1 : event.key.toLowerCase().charCodeAt(0) - 97;
      view.root.querySelectorAll(".choices .choice")[n]?.click();
      return;
    }
    if (event.key !== "Enter" || event.shiftKey || event.target.tagName === "BUTTON") return;
    event.preventDefault();
    const btn = action.querySelector(".key");
    if (btn && !btn.disabled) btn.click();
  };

  const first = source.next(null, null);
  if (first) show(first);
  else onFinish();

  return {
    shell: frame, // the element of the player, for a game that wants to restyle it between questions
    finish() {
      if (finished) return;
      finished = true;
      clearTimeout(auto);
      stopSpeaking();
      onFinish();
    },
  };
}

// Fixed lesson: each exercise is asked; wrong ones return once at the end. Only the first answer counts.
export function lessonSource(exercises, { label, guided } = {}) {
  const queue = [...exercises];
  const firstTry = new Map();
  const answers = new Map();
  const requeued = new Set();
  let done = 0;
  return {
    results: () => exercises.map((e) => ({ id: e.id, ok: firstTry.get(e.id) === true })),
    answers: () => exercises.filter((e) => answers.has(e.id)).map((e) => ({ id: e.id, ...answers.get(e.id) })),
    label: (ex) => (requeued.has(ex.id) && firstTry.has(ex.id) ? "One more time" : label?.(ex)),
    guided: (ex) => Boolean(guided?.(ex)) && !firstTry.has(ex.id),
    // The second try of a guided question: it moves the bar, and the first answer stays as it was.
    settle(ex, ok) { if (ok) { done += 1; queue.splice(queue.lastIndexOf(ex), 1); } },
    record(ex, ok, extra = {}) {
      if (!answers.has(ex.id)) answers.set(ex.id, extra);
      if (!firstTry.has(ex.id)) firstTry.set(ex.id, ok);
      if (ok) done += 1;
      else if (!requeued.has(ex.id)) { requeued.add(ex.id); queue.push(ex); }
    },
    next() { return queue.shift() || null; },
    progress: () => Math.min(1, done / exercises.length),
  };
}
