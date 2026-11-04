import { api } from "../api.js";
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { canListen, listen, stopSpeaking } from "../audio.js";
import { createRecorder } from "../recorder.js";
import { labFrame } from "./labs.js";
import { similarity } from "../../content/grade.js";
import { shadowingItems, shadowingIndex, SHADOW_LEVELS, levelFor } from "../../content/shadowing.js";

const CLIPS = "/audio/shadow/";
const LOOP_PAUSE = 600;
const LEVEL_NAMES = { A2: "Easy", B1: "Medium", B2: "Hard" };
// Safari on iPhone/iPad cannot share the microphone between recording and speech recognition.
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export async function shadowingView(root, ctx) {
  const { done } = await api("/shadowing");
  let level = levelFor(ctx.me?.user?.level);
  try { level = localStorage.getItem("shadow-level") || level; } catch { /* default level */ }
  const chips = h("div", { class: "tags song-filter", role: "group", "aria-label": "Level" });
  const list = h("ul", { class: "rows" });

  const row = (item) => h("li", {}, h("a", { class: "row song-row", href: `#/shadow/${item.id}` },
    h("span", { class: `song-level lvl-${item.level}` }, item.level),
    h("span", { class: "row-text" }, h("b", {}, item.title), h("small", {}, `${item.topic} · ${item.sentences.length} sentences${done[item.id] ? " · done" : ""}`)),
    done[item.id] ? icon("Check", 22) : icon("ChevronRight", 22)));

  const render = () => {
    try { localStorage.setItem("shadow-level", level); } catch { /* not kept */ }
    chips.replaceChildren(...SHADOW_LEVELS.map((l) => h("button", {
      class: "tag chip-btn", type: "button", "aria-pressed": String(level === l), onClick: () => { level = l; render(); },
    }, `${LEVEL_NAMES[l]} · ${l}`)));
    list.replaceChildren(...shadowingItems.filter((i) => i.level === level).map(row));
  };
  render();

  labFrame(root, ctx, "Shadowing",
    h("p", { class: "tip" }, "Listen to a real speaker, then repeat each sentence at the same time, copying the rhythm and intonation. Record yourself and compare."),
    chips, list,
    h("p", { class: "shadow-credits muted" }, "Recordings: VOA Learning English (public domain) and Tatoeba contributors (CC BY / CC0). Each exercise links to its source."));
}

export async function shadowItemView(root, ctx, id) {
  const item = shadowingIndex.get(id);
  if (!item) return ctx.go("#/shadowing");
  const files = item.sentences.map((s) => CLIPS + s.file);
  const player = new Audio();
  player.setAttribute("playsinline", "");
  const recorder = createRecorder();
  let run = 0; // bumps on every stop, so a finished clip from an old run never chains on
  let timer = null;
  let recordingUrl = null;
  let recognition = null;

  const stopAudio = () => {
    run += 1;
    clearTimeout(timer);
    player.onended = null;
    player.pause();
  };
  const cleanup = () => {
    stopAudio();
    recognition?.stop();
    recorder.release();
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  };
  window.addEventListener("hashchange", cleanup, { once: true });
  stopSpeaking();

  const play = (src, rate = 1) => new Promise((resolve) => {
    const mine = run;
    player.src = src;
    player.playbackRate = rate;
    player.onended = () => { if (mine === run) resolve(true); };
    player.onerror = () => resolve(false);
    player.play().catch(() => resolve(false));
  });
  const playAll = async (list, rate = 1) => {
    const mine = run;
    for (const src of list) {
      if (mine !== run || !(await play(src, rate))) return false;
      await new Promise((r) => { timer = setTimeout(r, 250); });
    }
    return mine === run;
  };

  const credit = () => h("p", { class: "shadow-credit muted" }, item.credit, " · ", h("a", { href: item.sourceUrl, target: "_blank", rel: "noopener" }, "Source"));
  const headphones = () => h("p", { class: "tip-box" }, icon("Headphones", 18), " Use headphones so your recording only picks up your voice.");
  const stepHead = (n, title) => h("p", { class: "shadow-step" }, `Step ${n} of 4 · ${title}`);
  const nav = (...buttons) => h("div", { class: "shadow-nav" }, ...buttons);
  const button = (cls, label, onClick, ...rest) => h("button", { class: `key ${cls}`, type: "button", onClick }, ...rest, label);

  // Every step starts clean: no playback, no open microphone and no take from the previous sentence.
  const show = (...children) => {
    stopAudio();
    recognition?.stop();
    recorder.release();
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = null;
    labFrame(root, ctx, item.title, ...children, credit());
  };

  // Record / Compare pair shared by the sentence and full-shadow steps. A refused microphone switches
  // recording off for the rest of the item.
  let micBlocked = false;
  const noRecording = () => h("p", { class: "muted" }, micBlocked
    ? "The microphone is blocked, so recording is off. Allow it in the browser settings, or just repeat aloud along with the audio."
    : "Recording is not available in this browser: repeat aloud along with the audio.");
  function recordControls({ original, onStart, onStop, hint }) {
    if (!recorder.supported || micBlocked) return { node: noRecording(), stop: async () => {} };
    const status = h("p", { class: "muted", "aria-live": "polite" });
    const recBtn = h("button", { class: "key key-signal", type: "button" }, icon("Mic", 22), h("span", {}, "Record"));
    const cmpBtn = h("button", { class: "key key-quiet", type: "button", disabled: true }, icon("Headphones", 22), h("span", {}, "Compare"));
    const label = recBtn.querySelector("span");
    const stop = async () => {
      if (!recorder.recording) return;
      const blob = await recorder.stop();
      recBtn.classList.remove("recording");
      label.textContent = "Record";
      onStop?.();
      if (blob) {
        if (recordingUrl) URL.revokeObjectURL(recordingUrl);
        recordingUrl = URL.createObjectURL(blob);
        cmpBtn.disabled = false;
        status.textContent = "Now press Compare: the original plays, then you.";
      }
    };
    recBtn.addEventListener("click", async () => {
      if (recorder.recording) return stop();
      stopAudio();
      try {
        await recorder.start();
      } catch (e) {
        if (e.message === "released") return; // the learner left this step while the permission prompt was open
        micBlocked = true;
        node.replaceChildren(noRecording());
        return;
      }
      recBtn.classList.add("recording");
      label.textContent = "Stop";
      status.textContent = "";
      if (hint && canListen && !appleMobile) {
        recognition = listen({ onText: (text) => { hint.textContent = `Words recognised: ${Math.round(similarity(hint.dataset.target, text) * 100)}%`; }, onEnd: () => { recognition = null; } });
      }
      onStart?.(stop);
    });
    cmpBtn.addEventListener("click", async () => {
      await stop();
      stopAudio();
      if (await original()) await play(recordingUrl);
    });
    const node = h("div", {}, h("div", { class: "shadow-controls" }, recBtn, cmpBtn), status);
    return { node, stop };
  }

  function listenStep() {
    const text = h("ol", { class: "shadow-text", hidden: true }, item.sentences.map((s) => h("li", {}, s.text)));
    const playBtn = button("key-info", "Play all", async () => {
      if (playBtn.classList.contains("playing")) { stopAudio(); playBtn.classList.remove("playing"); return; }
      playBtn.classList.add("playing");
      await playAll(files);
      playBtn.classList.remove("playing");
    }, icon("Play", 22));
    show(stepHead(1, "Listen"),
      h("p", {}, "Listen to the whole recording first, without reading. Notice where the speaker pauses and which words are stressed."),
      h("div", { class: "shadow-controls" }, playBtn,
        button("key-quiet", "Show text", (e) => { text.hidden = !text.hidden; e.currentTarget.lastChild.textContent = text.hidden ? "Show text" : "Hide text"; })),
      text,
      nav(button("key-primary wide", "Start shadowing", () => sentenceStep(0))));
  }

  function sentenceStep(i) {
    const sentence = item.sentences[i];
    let loop = false;
    let rate = 1;
    const hint = h("p", { class: "shadow-hint muted", "aria-live": "polite", "data-target": sentence.text });
    const once = async () => {
      const mine = run;
      if (!(await play(files[i], rate))) return false;
      if (loop && mine === run) timer = setTimeout(once, LOOP_PAUSE);
      return true;
    };
    const loopBtn = button("key-quiet", "Loop", () => {
      loop = !loop;
      loopBtn.setAttribute("aria-pressed", String(loop));
      if (loop) { stopAudio(); once(); } else { clearTimeout(timer); }
    }, icon("Repeat", 22));
    loopBtn.setAttribute("aria-pressed", "false");
    const speedBtn = button("key-quiet", "Speed 1×", () => {
      rate = rate === 1 ? 0.75 : 1;
      speedBtn.lastChild.textContent = `Speed ${rate}×`;
      player.playbackRate = rate;
    }, icon("Turtle", 22));
    const rec = recordControls({ original: () => play(files[i], 1), hint, onStart: () => { loop = false; loopBtn.setAttribute("aria-pressed", "false"); } });
    const last = i === item.sentences.length - 1;
    show(stepHead(2, `Sentence ${i + 1} of ${item.sentences.length}`),
      h("p", { class: "stem lg shadow-line" }, sentence.text),
      h("div", { class: "shadow-controls" }, button("key-info", "Play", () => { stopAudio(); once(); }, icon("Volume2", 22)), loopBtn, speedBtn),
      h("p", { class: "muted" }, "Play it, then press Record and say it with the same rhythm. Loop it and speak along until it feels natural."),
      rec.node, hint, headphones(),
      nav(button("key-quiet", "Back", () => (i ? sentenceStep(i - 1) : listenStep())),
        button("key-primary", last ? "Full shadow" : "Next sentence", () => (last ? fullStep() : sentenceStep(i + 1)))));
  }

  function fullStep() {
    const text = h("ol", { class: "shadow-text" }, item.sentences.map((s) => h("li", {}, s.text)));
    const rec = recordControls({
      original: () => playAll(files),
      // Recording starts the playback, so the learner speaks along with the whole text.
      onStart: async (stop) => { if (await playAll(files)) stop(); },
      onStop: () => stopAudio(),
    });
    show(stepHead(3, "Full shadow"),
      h("p", {}, "Play the whole recording and speak along at the same time.",
        recorder.supported ? " To hear yourself afterwards, press Record instead: it plays everything while recording you and stops by itself at the end." : ""),
      h("div", { class: "shadow-controls" }, button("key-info", "Play all", () => { stopAudio(); playAll(files); }, icon("Play", 22))),
      rec.node, text, headphones(),
      nav(button("key-quiet", "Back", () => sentenceStep(item.sentences.length - 1)), button("key-primary", "Finish", checkStep)));
  }

  function checkStep() {
    const status = h("p", { class: "muted", "aria-live": "polite" });
    const rate = (rating) => async () => {
      root.querySelectorAll(".shadow-rate button").forEach((b) => { b.disabled = true; });
      try {
        const res = await api("/shadowing", { itemId: item.id, rating });
        ctx.me = res;
        show(h("div", { class: "shadow-done" }, icon("Check", 40), h("h2", {}, "Well done!"), h("p", {}, `+${res.gained} XP`)),
          nav(h("a", { class: "key key-primary wide", href: "#/shadowing" }, "Back to Shadowing"), button("key-quiet wide", "Practice again", listenStep)));
      } catch (e) {
        status.textContent = e.message;
        root.querySelectorAll(".shadow-rate button").forEach((b) => { b.disabled = false; });
      }
    };
    show(stepHead(4, "Self-check"),
      h("p", {}, "How close were you to the speaker’s rhythm and pronunciation?"),
      h("div", { class: "choices shadow-rate" },
        h("button", { class: "choice", type: "button", onClick: rate(3) }, "Very close"),
        h("button", { class: "choice", type: "button", onClick: rate(2) }, "Some parts"),
        h("button", { class: "choice", type: "button", onClick: rate(1) }, "Hard to follow")),
      status);
  }

  listenStep();
}
