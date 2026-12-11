// Course screens: lesson (explain, practise, produce, see what you know), card library and daily review.
// Loaded on demand. The content arrives from the server lesson by lesson.
import { api } from "../api.js";
import { h, mount, toast } from "../dom.js";
import { icon } from "../icons.js";
import { scene } from "../mascot.js";
import { speak, stopSpeaking, listen, canListen } from "../audio.js";
import { createDictation } from "../dictation.js";
import { runPlayer, lessonSource } from "./player.js";
import { itemIndex } from "../../content/index.js";

export const STATE = {
  new: ["New", "You have not studied it yet."],
  learning: ["Learning", "You have seen it, but you still miss it."],
  recognised: ["Recognised", "You understand it when you read or hear it."],
  usable: ["Usable", "You can recall it and use it in different contexts."],
  mastered: ["Mastered", "You produced it yourself and still remember it after three weeks."],
};
export const stateChip = (state) => h("span", { class: `state state-${state}`, title: STATE[state][1] }, STATE[state][0]);

const TYPE = { word: "Word", pv: "Phrasal verb", collocation: "Collocation", idiom: "Idiom", expression: "Expression", "false-friend": "False friend", grammar: "Grammar" };
const GRAMMAR = {
  separable: "Separable: the object can go in the middle, and a pronoun (it, them) must.",
  inseparable: "Inseparable: keep the words together.",
  intransitive: "No object after it.",
};
const STAGE = { understand: "Understand", guided: "Guided practice", context: "In context", recall: "Recall", produce: "Your turn" };
const plain = (s) => s.replace(/[{}]/g, "");
// "{…}" marks the target inside an example.
const marked = (s) => s.split(/(\{[^}]*\})/).filter(Boolean).map((part) => (part.startsWith("{") ? h("mark", {}, part.slice(1, -1)) : part));

export function whenDue(ms) {
  if (!ms) return "";
  const days = Math.ceil((ms - Date.now()) / 86400000);
  return days <= 0 ? "review now" : days === 1 ? "review tomorrow" : `review in ${days} days`;
}

const exampleRow = (text, note) => h("li", { class: "example" },
  h("button", { class: "icon-btn", type: "button", "aria-label": `Listen: ${plain(text)}`, onClick: () => speak(plain(text)) }, icon("Volume2", 20)),
  h("div", {}, h("p", {}, marked(text)), note ? h("small", {}, note) : null));

function cardPanel(p, { state } = {}) {
  return h("article", { class: "learn-card" },
    h("div", { class: "learn-head" }, h("span", { class: "tag" }, TYPE[p.kind], p.level ? ` · ${p.level}` : ""), state ? stateChip(state) : null),
    h("h2", { class: "pv-word" }, p.term),
    h("p", { class: "pv-meaning" }, p.def),
    h("p", { class: "pv-es", lang: "es" }, p.es),
    h("ul", { class: "examples" }, p.examples.map((x) => exampleRow(x.text, x.ctx))),
    p.pattern || p.rule ? h("div", { class: "how" }, h("h3", {}, "How it works"),
      p.pattern ? h("p", { class: "pattern" }, p.pattern) : null,
      p.grammar ? h("p", {}, GRAMMAR[p.grammar]) : null,
      p.rule ? h("p", {}, p.rule) : null,
      p.forms ? h("p", { class: "muted" }, p.forms) : null) : null,
    p.trap ? watchOut(p.trap) : null,
    p.rel?.length ? h("p", { class: "muted" }, h("b", {}, "Related: "), p.rel.join(" · ")) : null);
}

const watchOut = (trap) => h("div", { class: "watch" }, h("h3", {}, "Watch out"),
  h("p", { class: "watch-bad" }, icon("X", 18), h("span", {}, trap.wrong)),
  h("p", { class: "watch-good" }, icon("Check", 18), h("span", {}, trap.right)),
  h("small", {}, trap.why));

const conceptPanel = (p) => h("article", { class: "learn-card" },
  h("h2", {}, p.title), h("p", { class: "learn-text" }, p.text),
  p.es ? h("p", { class: "pv-es", lang: "es" }, p.es) : null,
  h("ul", { class: "examples" }, p.examples.map((x) => exampleRow(x.text, x.es))),
  p.watch ? h("div", { class: "watch" }, h("h3", {}, "Watch out"), h("p", {}, p.watch)) : null);

const compareBox = (compare) => (compare?.length ? h("div", { class: "how" }, h("h3", {}, "Don't confuse it with"),
  h("ul", { class: "compare" }, compare.map(([term, text]) => h("li", {}, h("b", {}, term), " ", text)))) : null);

// Explanation first, one idea per screen.
export function teach(root, { title, goal, panels, start = "Start practising", onExit, onDone }) {
  let at = 0;
  const draw = () => {
    stopSpeaking();
    const last = at === panels.length - 1;
    mount(root, h("div", { class: "player" },
      h("header", { class: "player-top" },
        h("button", { class: "icon-btn", type: "button", "aria-label": "Exit lesson", onClick: () => { stopSpeaking(); onExit(); } }, icon("X", 24)),
        h("div", { class: "steps", role: "img", "aria-label": `Explanation ${at + 1} of ${panels.length}` }, panels.map((_, i) => h("i", { class: i <= at ? "on" : "" })))),
      h("main", { class: "stage", tabindex: "-1" },
        h("p", { class: "stage-label" }, "Learn"),
        at === 0 ? h("div", { class: "lesson-intro" }, h("h1", {}, title), goal ? h("p", { class: "muted" }, goal) : null) : null,
        panels[at]),
      h("div", { class: "action-bar row-actions" },
        at ? h("button", { class: "key key-quiet", type: "button", onClick: () => { at -= 1; draw(); } }, "Back") : null,
        h("button", { class: "key key-primary wide", type: "button", onClick: () => { if (last) { stopSpeaking(); onDone(); } else { at += 1; draw(); } } }, last ? start : "Next"))));
    root.querySelector(".stage").focus({ preventScroll: true });
  };
  root.onkeydown = null;
  draw();
}

// Free production: the learner writes or speaks, and the coach checks only the target.
export function produceView(root, { item, title = "Your turn", onExit, onDone }) {
  let dictation = null;
  let spoken = false;
  root.onkeydown = null;
  const stop = () => { dictation?.cancel(); dictation = null; };
  const leave = (fn) => () => { stop(); stopSpeaking(); fn(); };
  window.addEventListener("hashchange", stop, { once: true });
  const text = h("textarea", { class: "answer-input", rows: "5", "aria-label": "Your answer", placeholder: "Write two or three sentences in English" });
  const result = h("div", { class: "produce-result", "aria-live": "polite" });
  const check = h("button", { class: "key key-primary wide", type: "button", disabled: true }, "Check my English");
  const skip = h("button", { class: "link", type: "button", onClick: leave(onDone) }, "Skip for now");
  const enable = () => { check.disabled = text.value.trim().split(/\s+/).length < 5; };
  text.addEventListener("input", () => { spoken = false; enable(); });
  const mic = canListen ? h("button", { class: "key key-quiet", type: "button", onClick: async () => {
    if (dictation) {
      const d = dictation;
      dictation = null;
      mic.classList.remove("recording");
      mic.lastChild.textContent = "Say it instead";
      await d.stop();
      enable();
      return;
    }
    stopSpeaking();
    spoken = true;
    dictation = createDictation({ listen, onText: (t) => { text.value = t; enable(); }, onError: () => toast("The microphone is not available. You can type your answer.") });
    dictation.start();
    mic.classList.add("recording");
    mic.lastChild.textContent = "Stop";
  } }, icon("Mic", 20), h("span", {}, "Say it instead")) : null;

  const show = (r) => {
    const box = (tone, head, ...rest) => h("div", { class: `verdict ${tone}` }, h("b", {}, icon(tone === "good" ? "Check" : tone === "bad" ? "X" : "Info", 20), head), ...rest);
    const model = h("details", { class: "script" }, h("summary", {}, "See an example answer"), h("p", {}, item.model));
    let view;
    if (r.own === false) view = box("note", "That is the example answer. Now write your own.");
    else if (r.used === false) view = box("note", `I can't find “${item.target}” in your answer.`, h("p", {}, "Add a sentence that uses it and check again."));
    else if (!r.checked) view = box("note", "Practice saved, not checked.", h("p", {}, "The AI coach is not available right now, so this answer does not count as proof that you can use it. Compare it with the example."));
    else if (r.correct) view = box("good", `You used “${item.target}” correctly.`, r.why ? h("p", {}, r.why) : null);
    else view = box("bad", "Almost. Look at this part:", h("p", {}, h("span", { class: "fix-said" }, r.said), " → ", h("b", {}, r.better)), r.why ? h("p", {}, r.why) : null);
    result.replaceChildren(view, model);
    const finished = r.correct || (r.used !== false && r.own !== false && !r.checked);
    if (finished) {
      check.replaceWith(h("button", { class: "key key-primary wide", type: "button", onClick: leave(onDone) }, "Continue"));
      skip.hidden = true;
    } else { check.textContent = "Check again"; check.disabled = false; }
    result.scrollIntoView({ block: "nearest" });
  };
  check.addEventListener("click", async () => {
    check.disabled = true;
    if (dictation) { const d = dictation; dictation = null; mic?.classList.remove("recording"); await d.stop(); }
    check.textContent = "Checking…";
    try { show(await api("/course/produce", { id: item.id, text: text.value, spoken })); } catch (e) { toast(e.message); check.textContent = "Check again"; check.disabled = false; }
  });

  mount(root, h("div", { class: "player" },
    h("header", { class: "player-top" }, h("button", { class: "icon-btn", type: "button", "aria-label": "Exit", onClick: leave(onExit) }, icon("X", 24)), h("div", { class: "steps" })),
    h("main", { class: "stage" },
      h("p", { class: "stage-label" }, title),
      h("div", { class: "exercise" }, h("h2", { class: "task" }, item.q), h("p", { class: "muted" }, "Use ", h("b", { class: "target" }, item.target), " in your answer."), text, mic, result)),
    h("div", { class: "action-bar" }, check, skip)));
  text.focus();
}

const conceptList = (list) => h("ul", { class: "known" }, list.map((c) => h("li", {}, h("span", {}, h("b", {}, c.term), h("small", {}, [c.es, whenDue(c.due)].filter(Boolean).join(" · "))), stateChip(c.state))));

function summary(root, { title, tone = "good", score, lines, concepts, missed, primary, secondary }) {
  root.onkeydown = null;
  mount(root, h("main", { class: `result ${tone}` },
    h("div", { class: "result-scene" }, scene(tone === "good" ? "bonk" : "taunt")),
    h("h1", {}, title),
    score != null ? h("p", { class: "score-big" }, `${score}%`) : null,
    h("ul", { class: "result-lines" }, lines.filter(Boolean).map((l) => h("li", {}, l))),
    concepts?.length ? h("section", { class: "block" }, h("h2", {}, "Where you stand now"), conceptList(concepts)) : null,
    missed?.length ? h("details", { class: "script" }, h("summary", {}, `Look again at what you missed (${missed.length})`), h("ul", {}, missed.map((m) => h("li", {}, m.why)))) : null,
    h("div", { class: "stack" }, primary, secondary)));
}
const link = (href, text, kind = "key-primary") => h("a", { class: `key ${kind} wide`, href }, text);

export async function learnView(root, ctx, id) {
  const { lesson } = await api(`/course/lesson/${encodeURIComponent(id)}`);
  const exit = () => ctx.go(`#/path/${lesson.level}`);
  const stageOf = new Map(Object.entries(lesson.stages).flatMap(([s, list]) => list.map((a) => [a.id, s])));
  const exercises = ["understand", "guided", "context", "recall"].flatMap((s) => lesson.stages[s]);
  const panels = lesson.learn.map((p) => (p.type === "card" ? h("div", { class: "stack" }, cardPanel(p), compareBox(p.compare)) : conceptPanel(p)));

  const done = (res) => {
    ctx.refresh().catch(() => {});
    const missed = exercises.filter((e) => res.missed.includes(e.id));
    const nextHref = res.next && (res.next.kind === "course" ? `#/learn/${res.next.id}` : `#/lesson/${res.next.id}`);
    summary(root, {
      title: res.passed ? "Lesson complete" : "Good start. One more round?", tone: res.passed ? "good" : "retry", score: res.score,
      lines: [res.passed ? "That is your score on the first try." : "You need 80% on the first try to open the next lesson.", `+${res.gained} XP`],
      concepts: res.concepts, missed,
      primary: res.passed && nextHref ? link(nextHref, `Next: ${res.next.title}`) : h("button", { class: "key key-primary wide", type: "button", onClick: () => ctx.go(`#/learn/${id}`) }, "Try the lesson again"),
      secondary: link(`#/path/${lesson.level}`, "Back to the path", "key-quiet"),
    });
  };
  const practise = () => {
    const source = lessonSource(exercises, { label: (ex) => STAGE[stageOf.get(ex.id)], guided: (ex) => stageOf.get(ex.id) === "guided" });
    runPlayer({
      root, source, onExit: exit,
      onFinish: async () => {
        const save = async () => {
          try {
            const res = await api("/course/lesson", { lessonId: id, answers: source.answers() });
            produceView(root, { item: lesson.stages.produce[0], onExit: () => done(res), onDone: () => done(res) });
          } catch (e) {
            // The answers are still here: nothing is lost if the connection comes back.
            summary(root, { title: "Could not save yet", tone: "retry", lines: [e.message, "Your answers are still on this screen."], primary: h("button", { class: "key key-primary wide", type: "button", onClick: save }, "Save again"), secondary: link(`#/path/${lesson.level}`, "Leave without saving", "key-quiet") });
          }
        };
        await save();
      },
    });
  };
  teach(root, { title: lesson.title, goal: lesson.goal, panels, onExit: exit, onDone: practise });
}

// Daily review: concepts that are due plus questions missed in the practice lessons.
export async function dailyReviewView(root, ctx) {
  const [course, old] = await Promise.all([api("/course/review"), api("/review")]);
  const mistakes = old.ids.map((id) => itemIndex.get(id)).filter(Boolean);
  const isMistake = new Set(mistakes.map((m) => m.id));
  const exercises = [];
  for (let i = 0; i < Math.max(course.items.length, mistakes.length); i += 1) exercises.push(...[course.items[i], mistakes[i]].filter(Boolean));
  const exit = () => ctx.go("#/home");
  if (!exercises.length) {
    return summary(root, { title: "You are up to date", lines: ["Nothing is due now. Waiting a little before a review is what makes memory last."], primary: link("#/path", "Learn something new"), secondary: link("#/challenge", "Play English Challenge", "key-quiet") });
  }
  const source = lessonSource(exercises, { label: (ex) => (isMistake.has(ex.id) ? "From your practice lessons" : "Daily review") });
  runPlayer({
    root, source, onExit: exit,
    onFinish: async () => {
      const save = async () => {
        const answers = source.answers();
        const mine = answers.filter((a) => !isMistake.has(a.id));
        const results = source.results().filter((r) => isMistake.has(r.id));
        try {
          // Each half is saved once, so pressing "Save again" cannot count an answer twice.
          if (mine.length && !save.course) save.course = await api("/course/review", { answers: mine });
          if (results.length && !save.old) save.old = await api("/review", { results });
        } catch (e) {
          return summary(root, { title: "Could not save yet", tone: "retry", lines: [e.message], primary: h("button", { class: "key key-primary wide", type: "button", onClick: save }, "Save again") });
        }
        const right = source.results().filter((r) => r.ok).length;
        const finish = () => {
          ctx.refresh().catch(() => {});
          const left = course.due - course.items.length;
          summary(root, {
            title: "Review complete", lines: [`${right} of ${exercises.length} right on the first try`, `+${(save.course?.gained || 0) + (save.old?.xp || 0)} XP`, left > 0 ? `${left} more are waiting.` : "What you missed comes back tomorrow."],
            concepts: save.course?.concepts, missed: exercises.filter((e) => source.results().some((r) => r.id === e.id && !r.ok) && e.why),
            primary: left > 0 ? h("button", { class: "key key-primary wide", type: "button", onClick: () => ctx.go("#/review") }, "Keep reviewing") : link("#/home", "Done"), secondary: left > 0 ? link("#/home", "Stop here", "key-quiet") : null,
          });
        };
        if (course.produce) produceView(root, { item: course.produce, title: "One sentence of your own", onExit: finish, onDone: finish });
        else finish();
      };
      await save();
    },
  });
}

// Phrasal verbs and vocabulary: search, filter, and what you know about each meaning.
export async function libraryView(root, ctx, kind) {
  const { entries } = await api(`/course/library/${kind}`);
  const isPv = kind === "phrasal-verbs";
  let query = "";
  let filter = "all";
  const list = h("ul", { class: "rows" });
  const count = h("p", { class: "muted", "aria-live": "polite" });
  const started = (s) => s.state !== "new";
  const FILTERS = isPv
    ? { all: "All", mine: "Started", new: "New", many: "Several meanings" }
    : { all: "All", mine: "Started", collocation: "Make and do", "false-friend": "False friends", idiom: "Idioms", expression: "Expressions", digital: "Digital culture" };
  const match = (e) => {
    const q = query.trim().toLowerCase();
    if (q && ![e.term, ...e.senses.flatMap((s) => [s.def, s.es])].some((t) => t.toLowerCase().includes(q))) return false;
    if (filter === "all") return true;
    if (filter === "mine") return e.senses.some(started);
    if (filter === "new") return !e.senses.some(started);
    if (filter === "many") return e.senses.length > 1;
    if (filter === "digital") return Boolean(e.digital);
    return e.type === filter;
  };
  const chips = Object.entries(FILTERS).map(([key, label]) => h("button", { class: "tag chip-btn", type: "button", "aria-pressed": String(key === filter), onClick: (ev) => {
    filter = key; chips.forEach((c) => c.setAttribute("aria-pressed", String(c === ev.currentTarget))); draw();
  } }, label));
  const draw = () => {
    const shown = entries.filter(match);
    count.textContent = `${shown.length} ${shown.length === 1 ? "card" : "cards"}, ${shown.reduce((n, e) => n + e.senses.length, 0)} meanings`;
    list.replaceChildren(...shown.map((e) => h("li", {}, h("a", { class: "row entry-row", href: `#/card/${e.entry}` },
      h("span", { class: "row-text" }, h("b", {}, e.term),
        e.senses.map((s) => h("span", { class: "sense-line" }, h("small", {}, `${s.es}`), stateChip(s.state)))),
      h("span", { class: "muted" }, e.level), icon("ChevronRight", 22)))));
    if (!shown.length) list.replaceChildren(h("li", { class: "muted" }, "No cards match. Try another word or filter."));
  };
  draw();
  mount(root,
    h("h1", { class: "title" }, isPv ? "Phrasal verbs" : "Vocabulary"),
    h("p", { class: "muted" }, isPv ? "Each meaning is learned on its own. Knowing “take off your shoes” is not knowing “business took off”." : "Words in company: collocations, idioms, useful expressions, false friends and the words of the digital world."),
    isPv ? h("a", { class: "pv-tile", href: "#/phrasal" }, icon("Sparkles", 18), h("b", {}, "Phrasal verb of the day"), icon("ChevronRight", 18)) : null,
    h("label", { class: "search" }, icon("Search", 20), h("span", { class: "sr" }, "Search in English or Spanish"), h("input", { type: "search", placeholder: "Search in English or Spanish", onInput: (e) => { query = e.target.value; draw(); } })),
    h("div", { class: "tags wrap", role: "group", "aria-label": "Filter" }, chips), count, list);
}

export async function cardView(root, ctx, entry) {
  const card = await api(`/course/entry/${encodeURIComponent(entry)}`);
  const back = card.type === "pv" ? "#/phrasal-verbs" : "#/vocabulary";
  const app = document.getElementById("app");
  const here = `#/card/${entry}`;
  const practise = () => {
    const source = lessonSource(card.practice, { label: () => card.term });
    runPlayer({
      root: app, source, onExit: () => ctx.go(here),
      onFinish: async () => {
        try {
          const res = await api("/course/review", { answers: source.answers() });
          summary(app, { title: "Nice practice", lines: [`${res.correct} of ${card.practice.length} right on the first try`, `+${res.gained} XP`], concepts: res.concepts, primary: h("button", { class: "key key-primary wide", type: "button", onClick: () => ctx.go(here) }, "Back to the card") });
        } catch (e) { toast(e.message); ctx.go(here); }
      },
    });
  };
  mount(root,
    h("a", { class: "back-link", href: back }, icon("ChevronLeft", 20), card.type === "pv" ? "Phrasal verbs" : "Vocabulary"),
    h("h1", { class: "title" }, card.term),
    card.senses.length > 1 ? h("p", { class: "muted" }, `${card.senses.length} meanings. The context tells you which one it is.`) : null,
    card.note ? h("p", { class: "tip-box" }, card.note) : null,
    h("button", { class: "key key-primary wide", type: "button", onClick: practise }, "Practise this card"),
    card.senses.map((s, i) => h("section", { class: "stack" }, cardPanel(s, { state: s.state }),
      h("div", { class: "use-it" }, h("p", {}, card.produce[i].q),
        h("div", { class: "duo" }, h("a", { class: "key key-quiet", href: `#/speaking/${s.id}` }, icon("Mic", 18), "Say it"), h("a", { class: "key key-quiet", href: `#/writing/${s.id}` }, icon("PenLine", 18), "Write it"))))),
    compareBox(card.compare),
    card.voices.length ? h("section", { class: "block" }, h("h2", {}, "Hear it in real voices"), h("ul", { class: "rows" }, card.voices.map((v) =>
      h("li", {}, h("a", { class: "row", href: `#/shadow/${v.id}` }, h("span", { class: "row-icon" }, icon("AudioLines", 24)), h("span", { class: "row-text" }, h("b", {}, v.title), h("small", {}, `“${v.text}”`)), icon("ChevronRight", 22)))))) : null);
}
