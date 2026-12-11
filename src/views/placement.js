// Level test: four sections with the format and the 1-6 scale of the current TOEFL iBT. The server draws, marks and
// scores; this file only shows one part at a time and collects the answers.
import { api } from "../api.js";
import { h, mount, toast } from "../dom.js";
import { icon } from "../icons.js";
import { playScript, stopSpeaking, listen, canSpeak, canListen } from "../audio.js";
import { createDictation } from "../dictation.js";
import { scene } from "../mascot.js";
import { SECTIONS, CAN_DO, oldTotal } from "../../content/placement/scale.js";

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const countWords = (text) => (text.match(/[A-Za-z'’]+/g) || []).length;
const day = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
// What was answered in the open part, so a reload does not lose it or give more time.
const draftKey = (test) => `level-test:${test.id}:${test.module.id}`;
const readDraft = (test) => { try { return JSON.parse(localStorage.getItem(draftKey(test))) || {}; } catch { return {}; } };
const writeDraft = (test, value) => { try { if (value) localStorage.setItem(draftKey(test), JSON.stringify(value)); else localStorage.removeItem(draftKey(test)); } catch { /* not kept */ } };

export async function placementView(root, ctx) {
  const info = await api("/placement");
  const open = async (restart) => {
    try { runPart(root, ctx, await api("/placement", { restart })); } catch (e) { toast(e.message); }
  };
  const [last] = info.results;
  const rows = [
    ["reading", "Missing letters, everyday texts and academic passages. The second part adapts to you."],
    ["listening", "Short replies, conversations, announcements and talks. You hear each one once."],
    ["writing", "Build sentences, write an email and join a class discussion."],
    ["speaking", "Repeat sentences and answer an interviewer. You need a microphone."],
  ];
  mount(root, h("main", { class: "intro lt-intro" },
    h("h1", {}, "Level test"),
    h("p", {}, "It measures the four skills with the same kinds of tasks and the same 1 to 6 scale as the current TOEFL iBT, and gives you your CEFR level."),
    last ? h("section", { class: "lt-last" }, h("div", { class: "level-badge" }, h("small", {}, "Level"), h("b", {}, last.cefr)), h("div", {}, h("b", {}, `Your last result: ${last.score.toFixed(1)} out of 6`), h("small", {}, day(last.finishedAt)), h("button", { class: "link-btn", type: "button", onClick: () => resultView(root, ctx, last) }, "See the details"))) : null,
    h("ul", { class: "lt-sections" }, rows.map(([id, text]) => h("li", {}, h("span", { class: "row-icon" }, icon(SECTIONS[id].icon, 24)), h("div", {}, h("b", {}, SECTIONS[id].name), h("small", {}, text))))),
    h("p", { class: "muted" }, "It takes about 60 minutes. You can stop after any of the nine parts and continue within seven days. Use headphones and do not use a dictionary."),
    h("div", { class: "stack" },
      info.open
        ? [h("button", { class: "key key-primary wide", type: "button", onClick: () => open(false) }, `Continue: part ${info.open.step} of ${info.parts.length}`), h("button", { class: "key key-quiet wide", type: "button", onClick: () => open(true) }, "Start again from the beginning")]
        : h("button", { class: "key key-primary wide", type: "button", onClick: () => open(false) }, last ? "Take a new test" : "Start the test"),
      info.results.some((r) => r.counted) ? null : h("a", { class: "key key-quiet wide", href: "#/quick-check" }, "No time now: 5-minute check"),
      h("a", { class: "key key-quiet wide", href: "#/home" }, "Back to Home")),
    h("p", { class: "lt-note" }, "This is a practice test made by Upword. It is not a TOEFL test, it is not connected with ETS, and its score is an estimate.")));
}

function runPart(root, ctx, test) {
  if (test.result) return finishView(root, ctx, test);
  const { module, tasks } = test;
  const draft = readDraft(test);
  const answers = draft.answers || {};
  // Reading and writing let you go back; what is heard or said happens once.
  const free = module.section === "reading" || module.id === "writing1";
  let index = Math.min(draft.index || 0, tasks.length - 1);
  let left = draft.left ?? (module.minutes || 0) * 60;
  let timer = null;
  let leave = () => {};
  let sent = false;
  const keep = () => writeDraft(test, { answers, index, left });
  const stopAll = () => { clearInterval(timer); leave(); stopSpeaking(); };
  const gone = () => { if (!sent) keep(); stopAll(); };
  window.addEventListener("hashchange", gone, { once: true });

  const send = async (body) => {
    if (sent) return;
    sent = true;
    stopAll();
    window.removeEventListener("hashchange", gone);
    mount(root, h("main", { class: "result", "aria-busy": "true" }, h("h1", {}, "Saving this part…")));
    try {
      const next = await api(`/placement/${test.id}/part`, { module: module.id, ...body });
      writeDraft(test, null);
      runPart(root, ctx, next);
    } catch (e) {
      sent = false;
      mount(root, h("main", { class: "result retry" }, h("h1", {}, "Could not save yet"), h("p", {}, e.message), h("p", { class: "muted" }, "Your answers are still here."),
        h("button", { class: "key key-primary wide", type: "button", onClick: () => send(body) }, "Save again")));
    }
  };

  const time = h("b", { class: "game-stat", role: "timer" });
  const drawTime = () => { time.replaceChildren(icon("Timer", 20), clock(Math.max(0, left))); time.classList.toggle("low", left <= 60); };
  const frame = (...children) => {
    mount(root, h("div", { class: "lt" },
      h("header", { class: "lt-top" },
        h("a", { class: "icon-btn", href: "#/home", "aria-label": "Leave the test. You can continue later." }, icon("X", 24)),
        h("div", {}, h("b", {}, module.title), h("small", {}, `Part ${test.step} of ${test.steps}`)), module.minutes ? time : null),
      h("div", { class: "progress-track lt-progress", role: "progressbar", "aria-valuenow": String(index + 1), "aria-valuemin": "1", "aria-valuemax": String(tasks.length), "aria-label": "Progress in this part" }, h("div", { class: "progress-fill", style: `width:${Math.round(((index + 1) / tasks.length) * 100)}%` })),
      h("main", { class: "lt-body" }, children)));
    window.scrollTo(0, 0);
  };

  const show = () => {
    leave();
    leave = () => {};
    const task = tasks[index];
    const last = index === tasks.length - 1;
    const set = (value) => { answers[task.id] = value; keep(); };
    const go = (step) => { if (step > 0 && last) return send({ answers }); index += step; keep(); show(); };
    const view = KINDS[task.type](task, { answer: answers[task.id], set, next: () => go(1), onLeave: (fn) => { leave = fn; } });
    const nextKey = h("button", { class: "key key-primary wide", type: "button", disabled: Boolean(view.wait), onClick: () => go(1) }, last ? "Finish this part" : "Next");
    view.ready?.(() => { nextKey.disabled = false; });
    frame(view.nodes, view.own ? null : h("div", { class: "lt-nav" }, free && index ? h("button", { class: "key key-quiet", type: "button", onClick: () => go(-1) }, "Back") : null, nextKey));
  };

  const start = () => {
    if (module.minutes) {
      drawTime();
      timer = setInterval(() => { left -= 1; drawTime(); if (left % 10 === 0) keep(); if (left <= 0) { toast("Time is up. This part was saved."); send({ answers }); } }, 1000);
    }
    show();
  };
  const works = module.section === "listening" ? canSpeak : module.section === "speaking" ? canSpeak && canListen : true;
  drawTime();
  frame(h("div", { class: "lt-about" }, icon(SECTIONS[module.section].icon, 40), h("h1", {}, module.title), ABOUT[module.id].map((p) => h("p", {}, p)),
    works ? null : h("p", { class: "storage-warn" }, module.section === "speaking" ? "This browser cannot recognise speech. Skip this section now, or take the test in Chrome or Edge." : "This browser cannot play the recordings. Skip this section now, or take the test in another browser."),
    h("button", { class: "key key-primary wide", type: "button", disabled: !works, onClick: start }, draft.answers ? "Continue this part" : "Start this part"),
    test.canSkip ? h("button", { class: "key key-quiet wide", type: "button", onClick: () => send({ skip: true }) }, `Skip ${SECTIONS[module.section].name} and leave it without a score`) : null));
}

const ABOUT = {
  reading1: ["Complete the missing letters of a text, then answer questions about messages, notices and an article.", "You have 11 minutes. You can go back inside this part."],
  reading2: ["These texts are chosen for you, after your first answers.", "You have 13 minutes."],
  listening1: ["First you hear one sentence and choose the best reply. Then you hear a conversation and an announcement.", "Each recording plays once. Put your headphones on."],
  listening2: ["These recordings are chosen for you, after your first answers.", "Each one plays once."],
  writing1: ["Put the words in order to answer each question. You need all of them.", "You have 6 minutes."],
  writing2: ["Write an email of 80 to 120 words that covers the three points.", "You have 8 minutes."],
  writing3: ["Read what the teacher and two students say, and add your own opinion. Write at least 100 words.", "You have 10 minutes."],
  speaking1: ["Listen to each sentence and repeat it exactly. The sentences get longer.", "Your browser turns your voice into text. The app does not save any audio."],
  speaking2: ["Answer four questions from an interviewer. You have 45 seconds for each one.", "Speak in full sentences and give reasons and examples."],
};

// Buttons that behave as one choice.
function choices(options, chosen, onPick, name) {
  const buttons = options.map((text, i) => h("button", { class: "choice", type: "button", "aria-pressed": String(i === chosen), onClick: () => { buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); onPick(i); } }, text));
  return h("div", { class: "choices", role: "group", "aria-label": name }, buttons);
}
const questionList = (task, answer, set) => {
  const given = [...(answer || task.questions.map(() => null))];
  return task.questions.map(({ q, options }, i) => h("section", { class: "lt-q" }, h("h2", {}, `${i + 1}. ${q}`), choices(options, given[i], (v) => { given[i] = v; set([...given]); }, q)));
};

// Plays a script once. Some browsers never say that a voice has ended, so the wait has a limit.
function playOnce(script, { label, onDone, onLeave, auto = false }) {
  let stop = () => {}, limit = null, over = false, begun = false;
  const status = h("span", { class: "muted", "aria-live": "polite" }, "It plays once.");
  const done = () => { if (over) return; over = true; clearTimeout(limit); status.textContent = "Finished."; onDone(); };
  const begin = () => {
    if (begun || over) return;
    begun = true;
    button.disabled = true;
    status.textContent = "Playing…";
    limit = setTimeout(done, 6000 + countWords(script.map((s) => s.text).join(" ")) * 750);
    stop = playScript(script, { onEnd: done });
  };
  const button = h("button", { class: "key key-info", type: "button", onClick: begin }, icon("Play", 22), label);
  onLeave(() => { over = true; clearTimeout(limit); stop(); });
  if (auto) setTimeout(begin, 500);
  return h("div", { class: "audio-row" }, button, status);
}

// Records one answer. With nothing heard, it offers one more try: silence is usually the microphone, not the learner.
function recorder({ seconds, onText, onLeave }) {
  let text = "", left = seconds, timer = null, began = 0, closed = false, tries = 0;
  const status = h("p", { class: "muted", "aria-live": "polite" });
  const count = h("b", { class: "game-stat", role: "timer" });
  const done = h("button", { class: "key key-primary wide", type: "button", onClick: () => stop() }, "I have finished");
  const box = h("div", { class: "lt-rec", hidden: true }, h("span", { class: "lt-dot" }, icon("Mic", 28)), count, status, done);
  let dictation = null;
  const draw = () => count.replaceChildren(clock(Math.max(0, left)));
  const start = () => {
    box.hidden = false;
    text = ""; left = seconds; began = Date.now(); tries += 1;
    status.textContent = "Recording. Speak now.";
    done.disabled = false;
    done.hidden = false;
    box.classList.add("on");
    draw();
    dictation = createDictation({ listen, onText: (t) => { text = t; }, onError: () => { status.textContent = "The microphone is not working. Check its permission and try again."; } });
    dictation.start();
    timer = setInterval(() => { left -= 1; draw(); if (left <= 0) stop(); }, 1000);
  };
  const stop = async () => {
    if (done.disabled) return;
    clearInterval(timer);
    done.disabled = true;
    box.classList.remove("on");
    status.textContent = "One moment…";
    const spent = Math.round((Date.now() - began) / 1000);
    await dictation.stop();
    if (closed) return;
    if (text.trim() || tries > 1) return onText(text.trim(), spent);
    done.hidden = true;
    status.textContent = "We did not hear anything.";
    const again = h("button", { class: "key key-info", type: "button", onClick: () => { row.remove(); start(); } }, "Record again");
    const row = h("div", { class: "lt-nav" }, again, h("button", { class: "key key-quiet", type: "button", onClick: () => onText("", spent) }, "Continue without an answer"));
    box.append(row);
  };
  onLeave(() => { closed = true; clearInterval(timer); dictation?.cancel(); });
  return { box, start };
}

// Listen first, then record.
function spoken(task, { seconds, label, save, next, onLeave }, ...head) {
  const closers = [];
  const rec = recorder({ seconds, onLeave: (fn) => closers.push(fn), onText: (text, spent) => { save(text, spent); next(); } });
  const audio = playOnce(task.script, { label, auto: true, onLeave: (fn) => closers.push(fn), onDone: rec.start });
  onLeave(() => closers.forEach((fn) => fn()));
  return { own: true, nodes: [head, audio, rec.box] };
}

const KINDS = {
  words(task, { answer, set }) {
    const given = [...(answer || [])];
    const inputs = [];
    const parts = task.text.split(/(\S*\[\d+\])/).map((part) => {
      const gap = part.match(/^(\S*)\[(\d+)\]$/);
      if (!gap) return part;
      const i = inputs.length, size = Number(gap[2]);
      const input = h("input", { class: "lt-gap", type: "text", maxlength: String(size), value: given[i] || "", style: `width:${size + 1.2}ch`, autocapitalize: "none", autocorrect: "off", autocomplete: "off", spellcheck: "false", "aria-label": `${gap[1]}, ${size} missing letters`, onInput: () => {
        given[i] = input.value;
        set(Array.from({ length: inputs.length }, (_, k) => given[k] || ""));
        if (input.value.length === size) inputs[i + 1]?.focus();
      } });
      inputs.push(input);
      return h("span", { class: "lt-word" }, gap[1], input, h("small", { "aria-hidden": "true" }, String(size)));
    });
    return { nodes: [h("h1", {}, "Write the missing letters"), h("p", { class: "muted" }, "The small number tells you how many letters are missing."), h("article", { class: "lt-text lt-gaps" }, h("h2", {}, task.title), h("p", {}, parts))] };
  },
  passage: (task, { answer, set }) => ({ nodes: [h("article", { class: `lt-text${task.daily ? " lt-daily" : ""}` }, h("h2", {}, task.title), task.text.split(task.daily ? "\n" : "\n\n").map((p) => h("p", {}, p))), questionList(task, answer, set)] }),
  reply(task, { answer, set, onLeave }) {
    const area = h("div", { class: "lt-after", hidden: true }, h("h2", {}, "Choose the best reply"), choices(task.options, answer, set, "Replies"));
    let enable = () => {};
    const audio = playOnce(task.script, { label: "Play", auto: true, onLeave, onDone: () => { area.hidden = false; enable(); } });
    return { wait: true, ready: (fn) => { enable = fn; }, nodes: [h("h1", {}, "Listen and choose a reply"), audio, area] };
  },
  listen(task, { answer, set, onLeave }) {
    const area = h("div", { class: "lt-after", hidden: true }, questionList(task, answer, set));
    let enable = () => {};
    const audio = playOnce(task.script, { label: "Play the recording", onLeave, onDone: () => { area.hidden = false; enable(); } });
    return { wait: true, ready: (fn) => { enable = fn; }, nodes: [h("h1", {}, task.name), h("p", { class: "muted" }, "You can take notes. The questions appear when the recording ends."), audio, area] };
  },
  build(task, { answer, set }) {
    const free = task.pieces.map((text, i) => ({ text, i }));
    const placed = [];
    for (const text of answer || []) { const at = free.findIndex((p) => p.text === text); if (at >= 0) placed.push(...free.splice(at, 1)); }
    const line = h("div", { class: "order-line", role: "group", "aria-label": "Your sentence" });
    const bank = h("div", { class: "lt-bank", role: "group", "aria-label": "Words to use" });
    const draw = () => {
      line.replaceChildren(...placed.map((p, k) => h("button", { class: "token", type: "button", "aria-label": `Remove ${p.text}`, onClick: () => { free.push(...placed.splice(k, 1)); free.sort((a, b) => a.i - b.i); change(); } }, p.text)));
      bank.replaceChildren(...free.map((p, k) => h("button", { class: "token", type: "button", onClick: () => { placed.push(...free.splice(k, 1)); change(); } }, p.text)));
    };
    const change = () => { draw(); set(placed.map((p) => p.text)); };
    draw();
    return { nodes: [h("h1", {}, "Build the answer"), h("p", { class: "lt-line" }, h("b", {}, "A: "), task.q), h("div", { class: "lt-build" }, h("b", {}, "B:"), line), bank] };
  },
  email: (task, o) => writing(task, o),
  discussion: (task, o) => writing(task, o, h("ul", { class: "lt-posts" }, task.posts.map(([who, text]) => h("li", {}, h("b", {}, who), h("p", {}, text))))),
  repeat: (task, o) => spoken(task, { ...o, seconds: 20, label: "Play", save: (text) => o.set(text) }, h("h1", {}, "Listen and repeat")),
  interview: (task, o) => spoken(task, { ...o, seconds: task.seconds, label: "Play the question", save: (text, seconds) => o.set({ text, seconds }) }, h("h1", {}, task.topic), h("p", { class: "lt-line" }, task.q)),
};

function writing(task, { answer, set }, extra) {
  const count = h("p", { class: "muted" });
  const draw = (text) => { const n = countWords(text); count.textContent = `${n} ${n === 1 ? "word" : "words"}. Write at least ${task.min}.`; };
  const area = h("textarea", { class: "lt-area", rows: "10", maxlength: "5000", spellcheck: "false", autocorrect: "off", "aria-label": "Your text", onInput: () => { set(area.value); draw(area.value); } });
  area.value = answer || "";
  draw(area.value);
  return { nodes: [h("h1", {}, task.title), task.q.split("\n").map((p) => h("p", { class: p.startsWith("•") ? "lt-point" : "" }, p)), extra, area, count] };
}

async function finishView(root, ctx, test) {
  ctx.refresh().catch(() => {});
  if (!test.result.waiting) return resultView(root, ctx, test.result);
  const wait = h("main", { class: "result" }, h("div", { class: "result-scene" }, scene("chase")), h("h1", {}, "The coach is reading your answers"), h("p", { class: "muted" }, "Your test is saved. This can take up to a minute."));
  mount(root, wait);
  let { result } = test;
  try { ({ result } = await api(`/placement/${test.id}/review`, {})); } catch (e) { toast(e.message); }
  ctx.refresh().catch(() => {});
  if (wait.isConnected !== false) resultView(root, ctx, result);
}

const FEEDBACK = { writing2: "Your email", writing3: "Your opinion", speaking2: "Your interview" };
const RIGHT = { reading: "answers right", listening: "answers right", writing: "sentences built", speaking: "sentences repeated" };
export function resultView(root, ctx, r) {
  const done = Object.entries(r.sections).filter(([, s]) => s).sort((a, b) => a[1].score - b[1].score);
  const [weakId, weak] = done[0];
  const [strongId, strong] = done.at(-1);
  const [low, high] = oldTotal(r.score);
  mount(root, h("main", { class: "result good lt-result" },
    h("div", { class: "lt-score" }, h("div", { class: "level-badge" }, h("small", {}, "Level"), h("b", {}, r.cefr)), h("div", {}, h("h1", {}, `${r.score.toFixed(1)} out of 6`), h("p", { class: "muted" }, `About ${low} to ${high} on the older 0–120 TOEFL scale`))),
    h("p", {}, CAN_DO[r.cefr]),
    r.provisional ? h("p", { class: "storage-warn", role: "status" }, "This result is provisional: some of your skills were not fully measured. See the notes below.") : null,
    r.counted === false ? h("p", { class: "storage-warn", role: "status" }, "You left most of the test empty, so your level did not change.") : null,
    h("section", { class: "block" }, h("h2", {}, "Your four skills"), h("ul", { class: "lt-skills" }, Object.entries(SECTIONS).map(([id, { name, icon: pic }]) => {
      const s = r.sections[id];
      if (!s) return h("li", {}, icon(pic, 22), h("b", {}, name), h("span", { class: "muted" }, "Not measured"));
      return h("li", {}, icon(pic, 22), h("b", {}, name), h("span", { class: "lt-band" }, `${s.score.toFixed(1)} · ${s.cefr}`),
        h("div", { class: "progress-track" }, h("div", { class: "progress-fill", style: `width:${Math.round(((s.score - 1) / 5) * 100)}%` })),
        h("small", {}, `${s.right} of ${s.total} ${RIGHT[id]}.${s.low < s.high ? ` Likely between ${s.low.toFixed(1)} and ${s.high.toFixed(1)}.` : ""}`),
        s.missing ? h("small", { class: "fire-text" }, id === "speaking" ? "The interview is not included in this score." : s.missing.length === 2 ? "Your two texts are not included in this score." : "One of your texts is not included in this score.") : null);
    }))),
    r.waiting ? h("button", { class: "key key-info wide", type: "button", onClick: () => finishView(root, ctx, { id: r.id, result: r }) }, "Ask the coach to read your answers again") : null,
    h("section", { class: "block" }, h("h2", {}, "Where to start"), h("p", {}, weak.score === strong.score ? "Your skills are balanced. Follow your path and keep all four alive." : `${SECTIONS[strongId].name} is your strongest skill. ${SECTIONS[weakId].name} will raise your level the most.`),
      h("a", { class: "row", href: SECTIONS[weakId].next.href }, h("span", { class: "row-icon" }, icon(SECTIONS[weakId].icon, 24)), h("span", { class: "row-text" }, h("b", {}, `Practise ${SECTIONS[weakId].name}`), h("small", {}, SECTIONS[weakId].next.text)), icon("ChevronRight", 22))),
    Object.entries(r.feedback || {}).filter(([, f]) => f.fixes.length || f.strengths.length).map(([id, f]) => h("section", { class: "block" }, h("h2", {}, `${FEEDBACK[id]}${f.level ? `: ${f.level}` : ""}`),
      f.strengths.map((s) => h("p", {}, s)), h("ul", { class: "missed" }, f.fixes.map((x) => h("li", {}, h("p", {}, `“${x.said}”`), h("b", {}, x.better), h("small", {}, x.why)))))),
    h("div", { class: "stack" }, h("a", { class: "key key-primary wide", href: "#/path" }, "View my path"), h("a", { class: "key key-quiet wide", href: "#/home" }, "Back to Home")),
    h("p", { class: "lt-note" }, "An estimate for practice, not an official score. The scale and its CEFR levels are the ones that ETS publishes; the questions and their difficulty are ours and have not been calibrated with real TOEFL candidates. The coach gives texts B2 at most, so Writing stops at about 4.5 here.")));
  window.scrollTo(0, 0);
}
