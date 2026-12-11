// English Challenge: short solo rounds about digital culture, plus the rounds made from the lessons.
// Every answer is explained, and what is missed comes back in the Daily Review.
import { api } from "../api.js";
import { h, mount, toast } from "../dom.js";
import { icon } from "../icons.js";
import { scene } from "../mascot.js";
import { correctText } from "../exercises.js";
import { runPlayer } from "./player.js";
import { categoryGrid, levelCard, dailyCard, missedView, categoryById, pointsFor } from "./digital.js";
import { CATEGORIES, GROUPS, groupOf } from "../../content/digital/categories.js";
import { wheel } from "../game/wheel.js";
import { intro } from "../game/intro.js";
import { floatText, confetti, countUp, buzz } from "../game/fx.js";
import { sfx, muteButton } from "../game/sound.js";
import { medalName, newMedals, starsFor } from "../game/medals.js";

const MODES = {
  classic: ["Target", "Classic", "Ten questions near your level, with no hurry."],
  time: ["Timer", "Against the clock", "Sixty seconds. The clock stops while you read the explanation."],
  ladder: ["TrendingUp", "Ladder", "From A1 to C2, and you have three lives."],
};
const NAMES = { "phrasal-verbs": "Phrasal verbs", "real-life": "Real-life English", sentences: "Sentence building", advanced: "Advanced English" };
const remembered = (key, or) => { try { return localStorage.getItem(key) || or; } catch { return or; } };
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* not kept */ } };
let lastStats = null; // the stats of the last lobby, to tell which medals a round has won

const modeRows = (best, start) => h("ul", { class: "rows" }, Object.entries(MODES).map(([id, [name, title, text]]) =>
  h("li", {}, h("button", { class: "row row-btn", type: "button", onClick: () => start(id) },
    h("span", { class: "row-icon" }, icon(name, 26)), h("span", { class: "row-text" }, h("b", {}, title), h("small", {}, text)),
    best[id] ? h("span", { class: "best" }, h("small", {}, "Best"), h("b", {}, best[id])) : icon("ChevronRight", 22)))));

export async function challengeView(root, ctx, page) {
  if (page === "missed") return missedView(root, ctx, play);
  const stats = await api("/challenge");
  const { digital } = stats;
  lastStats = digital.categories;
  const saved = remembered("challenge-digital", "digital");
  let category = categoryById.has(saved) ? saved : "digital";
  const modesTitle = h("h2", {});
  const choose = (id) => {
    category = id;
    remember("challenge-digital", id);
    modesTitle.textContent = `Play ${id === "digital" ? "all categories" : categoryById.get(id).name}`;
  };
  choose(category);
  // The wheel picks a category for you; a round starts only when you press its button.
  const grid = categoryGrid(digital, category, choose);
  const landed = h("div", { class: "wheel-landed" });
  const panel = h("div", { class: "cat-panel" });
  const tabs = h("div", { class: "tabs", role: "group", "aria-label": "World" });
  const showWorld = (world) => {
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.world === world)));
    panel.querySelectorAll("[data-group]").forEach((el) => { el.hidden = el.dataset.group !== world; });
  };
  tabs.append(...GROUPS.map(([id, title]) => h("button", { class: "tag chip-btn", type: "button", "data-world": id, onClick: () => showWorld(id) }, title)));
  panel.append(tabs, ...grid.flat(2));
  const six = [...CATEGORIES].sort(() => Math.random() - 0.5).slice(0, 6); // the wheel is a quick game of luck, six at a time
  const spinner = wheel({ categories: six, onLanded: (c) => {
    choose(c.id);
    grid.mark(c.id);
    showWorld(groupOf(c));
    landed.replaceChildren(h("p", { class: `landed-name cat-${c.id}` }, icon(c.icon, 22), h("b", {}, c.name)),
      h("button", { class: "key key-primary wide", type: "button", onClick: () => play(ctx, "classic", c.id) }, `Play ${c.short}`));
  } });
  showWorld(categoryById.has(category) && category !== "digital" ? groupOf(categoryById.get(category)) : GROUPS[0][0]);
  mount(root,
    h("div", { class: "title-row" }, h("h1", { class: "title" }, "English Challenge"), muteButton()),
    h("div", { class: "hub" },
      h("div", { class: "hub-play" }, dailyCard(digital.daily, () => play(ctx, "daily", "digital")), levelCard(digital)),
      h("section", { class: "hub-cats" }, h("h2", {}, "Pick a category"), panel),
      h("section", { class: "hub-modes" }, modesTitle, modeRows(digital.best, (mode) => play(ctx, mode, category)),
      digital.missed ? h("a", { class: "row", href: "#/challenge/missed" }, h("span", { class: "row-icon" }, icon("RotateCcw", 26)), h("span", { class: "row-text" }, h("b", {}, "Missed questions"), h("small", {}, `${digital.missed} to try again`)), icon("ChevronRight", 22)) : null),
      h("section", { class: "hub-wheel arcade-lobby" }, h("h2", {}, "Feeling lucky?"), spinner.el, landed)),
    accuracy("How you are doing", digital.categories.filter((c) => c.answered >= 5).map((c) => [categoryById.get(c.id).short, Math.round((c.correct / c.answered) * 100)])),
    lessonRounds(ctx, stats));
}

const accuracy = (title, rows, note) => (rows.length ? h("section", { class: "block" }, h("h2", {}, title), h("ul", { class: "skills" }, rows.sort((a, b) => b[1] - a[1]).map(([name, percent]) =>
  h("li", {}, h("span", {}, name), h("div", { class: "progress-track" }, h("div", { class: "progress-fill", style: `width:${percent}%` })), h("b", {}, `${percent}%`)))), note ? h("p", { class: "muted" }, note) : null) : null);

// The first version of the game: grammar, phrasal verbs and the rest, from the lessons. Its results stay where they were.
function lessonRounds(ctx, stats) {
  let category = stats.categories.some((c) => c.id === remembered("challenge-category")) ? remembered("challenge-category") : "mixed";
  const chips = [{ id: "mixed", name: "Surprise me" }, ...stats.categories].map((c) => h("button", {
    class: "tag chip-btn", type: "button", "aria-pressed": String(c.id === category),
    onClick: (e) => { category = c.id; remember("challenge-category", c.id); chips.forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); },
  }, c.name));
  return h("details", { class: "unit lesson-rounds" },
    h("summary", { class: "unit-head" }, h("span", { class: "unit-title" }, h("b", {}, "English skills rounds"), h("small", {}, "Grammar, phrasal verbs, listening and more, from your lessons")), icon("ChevronRight", 20)),
    h("div", { class: "stack" }, h("div", { class: "tags wrap", role: "group", "aria-label": "Skill" }, chips), modeRows(stats.best, (mode) => play(ctx, mode, category)),
      accuracy("Your skills", stats.categories.filter((c) => c.played >= 5).map((c) => [c.name, Math.round((c.correct / c.played) * 100)]), `${stats.games} ${stats.games === 1 ? "round" : "rounds"} played · longest streak ${stats.bestStreak}`)));
}

async function play(ctx, mode, category) {
  const root = document.getElementById("app");
  let game;
  try { game = await api("/challenge", { mode, category }); } catch (e) { return toast(e.message); }
  const arcade = Boolean(game.digital);
  if (arcade) {
    const own = categoryById.get(category);
    const label = { daily: "Daily challenge", mistakes: "Missed questions" }[mode] || MODES[mode]?.[1] || "Round";
    const ready = await intro(root, { category, name: own ? own.name : "All categories", picture: own ? own.icon : "Layers", mode: label, note: MODES[mode]?.[2] });
    if (!ready) return;
  }
  const queue = [...game.items];
  const answers = [];
  const missed = [];
  let streak = 0;
  let points = 0;
  let lives = game.lives || 0;
  let left = game.seconds || 0;
  let timer = null;
  let running = false;

  const clock = h("b", { class: "game-stat", role: "timer" });
  const hearts = h("b", { class: "game-stat lives" });
  const score = h("b", { class: "game-stat score" });
  const fire = h("b", { class: "game-stat fire" });
  const step = h("b", { class: "game-stat step" });
  const shell = () => root.querySelector(".player") || document.createElement("div"); // the player is built before its first question shows

  const ring = arcade && game.seconds ? timerRing() : null;
  let gain = 0;
  const draw = () => {
    if (ring) { ring.set(left / game.seconds); clock.replaceChildren(ring.el, h("span", {}, `${left}s`)); } else clock.replaceChildren(icon("Timer", 20), `${left}s`);
    clock.classList.toggle("low", left <= 10);
    step.textContent = game.seconds || game.lives ? "" : `${Math.min(answers.length + (running ? 1 : 0), game.items.length)} / ${game.items.length}`;
    hearts.replaceChildren(...Array.from({ length: game.lives || 0 }, (_, i) => { const s = icon("Heart", 20); if (i >= lives) s.classList.add("lost"); return s; }), h("span", { class: "sr" }, `${lives} lives left`));
    score.replaceChildren(icon("Star", 20), String(points), h("span", { class: "sr" }, " points"));
    fire.replaceChildren(icon("Flame", 20), String(streak), h("span", { class: "sr" }, " in a row"));
  };
  draw();
  const stop = () => { clearInterval(timer); timer = null; };
  window.addEventListener("hashchange", stop, { once: true });

  const source = {
    next: () => (game.lives && lives === 0 ? null : queue.shift() || null),
    progress: () => answers.length / game.items.length,
    label: (ex) => (game.digital
      ? h("span", { class: `q-label cat-${ex.category}` }, icon(categoryById.get(ex.category).icon, 18), `${categoryById.get(ex.category).short} · ${ex.topicName}`, h("span", { class: "q-level" }, ex.cefr))
      : NAMES[ex.category] || ex.category[0].toUpperCase() + ex.category.slice(1)),
    record(ex, ok, { response }) {
      answers.push({ id: ex.id, response });
      streak = ok ? streak + 1 : 0;
      gain = ok && game.digital ? pointsFor(ex, streak) : 0;
      points += gain;
      if (!ok) { missed.push(ex); lives = Math.max(0, lives - 1); }
    },
  };
  const game$ = runPlayer({
    root, source, hints: false, arcade, shell: arcade ? "arcade" : "",
    header: h("div", { class: "game-bar" }, game.seconds ? clock : null, game.lives ? hearts : null, game.digital ? score : null, arcade ? step : null, fire, arcade ? muteButton() : null),
    onShow: (ex) => {
      running = true;
      if (arcade) shell().className = `player arcade cat-${ex.category}`;
      draw();
    },
    onCheck: (ok) => {
      running = false;
      draw();
      if (!arcade) return;
      // What a right answer feels like, and what a wrong one does. Both are short and can be switched off.
      if (ok) { sfx.correct(); floatText(shell(), `+${gain}`); if (streak >= 3) floatText(shell(), `${streak} in a row`, "combo"); fire.classList.toggle("hot", streak >= 3); } else { sfx.wrong(); buzz(70); const stage = shell().querySelector(".stage"); stage?.classList.add("shake"); setTimeout(() => stage?.classList.remove("shake"), 450); fire.classList.remove("hot"); }
    },
    onExit: () => { stop(); ctx.go("#/challenge"); },
    onFinish: async () => {
      stop();
      if (!answers.length) return result(root, ctx, { mode, category, game, missed, res: null });
      const save = async () => {
        try { result(root, ctx, { mode, category, game, missed, res: await api(`/challenge/${game.id}`, { answers }) }); } catch (e) {
          mount(root, h("main", { class: "result retry" }, h("h1", {}, "Could not save yet"), h("p", {}, e.message), h("button", { class: "key key-primary wide", type: "button", onClick: save }, "Save again"), h("a", { class: "key key-quiet wide", href: "#/challenge" }, "Leave")));
        }
      };
      await save();
    },
  });
  if (game.seconds) timer = setInterval(() => {
    if (!running) return;
    left -= 1;
    draw();
    if (left <= 0) { stop(); game$.finish(); }
  }, 1000);
}

function result(root, ctx, { mode, category, game, missed, res }) {
  root.onkeydown = null;
  ctx.refresh().catch(() => {});
  if (game.digital && res) return arcadeResult(root, ctx, { mode, category, game, missed, res });
  const good = res && res.correct / res.total >= 0.6;
  const again = mode === "daily" ? null : h("button", { class: "key key-primary wide", type: "button", onClick: () => play(ctx, mode, category) }, "Play again");
  mount(root, h("main", { class: `result ${good ? "good" : "retry"}` },
    h("div", { class: "result-scene" }, scene(good ? "bonk" : "taunt")),
    h("h1", {}, !res ? "Time ran out" : res.correct === res.total ? "Perfect round" : good ? "Well played" : "Good practice"),
    res ? h("p", { class: "score-big" }, `${res.correct} / ${res.total}`) : h("p", {}, "You did not answer any question this time."),
    res?.levelUp ? h("p", { class: "level-up" }, icon("TrendingUp", 22), `New level in Digital Culture: ${res.level.name}`) : null,
    res ? h("ul", { class: "result-lines" }, res.points != null ? h("li", {}, `${res.points} points`) : null, h("li", {}, `Longest streak: ${res.bestStreak}`), h("li", {}, `+${res.gained} XP`)) : null,
    res?.words?.length ? h("section", { class: "block" }, h("h2", {}, "Added to your Daily Review"), h("ul", { class: "known" }, res.words.map((w) => h("li", {}, h("span", {}, h("b", {}, w.term), h("small", { lang: "es" }, w.es)))))) : null,
    missed.length ? h("section", { class: "block" }, h("h2", {}, "Worth another look"), h("ul", { class: "missed" }, missed.map((m) =>
      h("li", {}, h("p", {}, m.q || m.say), h("b", {}, correctText(m) || m.pairs?.map(([a, b]) => `${a}: ${b}`).join(". ")), h("small", {}, m.why)))),
      h("p", { class: "muted" }, game.digital ? "They wait for you in Missed questions." : "They will be in your Daily Review tomorrow.")) : null,
    h("div", { class: "stack" }, again,
      h("button", { class: `key ${again ? "key-quiet" : "key-primary"} wide`, type: "button", onClick: () => ctx.go("#/challenge") }, again ? "Change the round" : "Back to English Challenge"))));
}

// A circle that empties while the time runs, for the rounds against the clock.
function timerRing() {
  const mk = (tag, attrs) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const length = 2 * Math.PI * 15;
  const arc = mk("circle", { class: "ring-arc", cx: "18", cy: "18", r: "15", "stroke-dasharray": length.toFixed(1), "stroke-dashoffset": "0" });
  const el = mk("svg", { class: "ring", viewBox: "0 0 36 36", "aria-hidden": "true" });
  el.append(mk("circle", { class: "ring-back", cx: "18", cy: "18", r: "15" }), arc);
  return { el, set: (share) => arc.setAttribute("stroke-dashoffset", (length * (1 - Math.max(0, Math.min(1, share)))).toFixed(1)) };
}

// The end of a Digital Culture round: stars, the score counting up, and the medals the round has won.
function arcadeResult(root, ctx, { mode, category, game, missed, res }) {
  const stars = starsFor(res.correct, res.total);
  const count = h("b", { class: "score-count" }, String(res.points ?? res.correct));
  const news = h("div", { class: "medal-news", "aria-live": "polite" });
  const again = mode === "daily" ? null : h("button", { class: "key key-primary wide", type: "button", onClick: () => play(ctx, mode, category) }, "Play again");
  const main = h("main", { class: `result arcade-result ${stars ? "good" : "retry"}` },
    h("div", { class: "big-stars", role: "img", "aria-label": `${stars} of 3 stars` }, [1, 2, 3].map((n) => h("span", { class: `big-star${n <= stars ? " on" : ""}`, style: `animation-delay:${n * 180}ms` }, icon("Star", 46)))),
    h("h1", {}, res.correct === res.total ? "Perfect round" : stars >= 2 ? "Well played" : "Good practice"),
    h("p", { class: "score-big" }, `${res.correct} / ${res.total}`),
    h("p", { class: "score-points" }, count, " points"),
    news,
    res.levelUp ? h("p", { class: "level-up" }, icon("TrendingUp", 22), `New level in Digital Culture: ${res.level.name}`) : null,
    h("ul", { class: "result-lines" }, h("li", {}, `Longest streak: ${res.bestStreak}`), h("li", {}, `+${res.gained} XP`)),
    res.words?.length ? h("section", { class: "block" }, h("h2", {}, "Added to your Daily Review"), h("ul", { class: "known" }, res.words.map((w) => h("li", {}, h("span", {}, h("b", {}, w.term), h("small", { lang: "es" }, w.es)))))) : null,
    missed.length ? h("section", { class: "block" }, h("h2", {}, "Worth another look"), h("ul", { class: "missed" }, missed.map((m) =>
      h("li", {}, h("p", {}, m.q || m.say), h("b", {}, correctText(m) || m.pairs?.map(([a, b]) => `${a}: ${b}`).join(". ")), h("small", {}, m.why)))),
      h("p", { class: "muted" }, "They wait for you in Missed questions.")) : null,
    h("div", { class: "stack" }, again,
      h("button", { class: `key ${again ? "key-info" : "key-primary"} wide`, type: "button", onClick: () => ctx.go("#/challenge") }, "Spin again"),
      missed.length ? h("a", { class: "key key-quiet wide", href: "#/challenge/missed" }, "Review what you missed") : null));
  mount(root, main);
  if (stars) { sfx.win(); confetti(main); }
  countUp(count, res.points ?? res.correct);
  // A medal is a count of questions known, so it is read again from the server once the round is saved.
  api("/challenge").then((fresh) => {
    const won = newMedals(lastStats, fresh.digital.categories);
    lastStats = fresh.digital.categories;
    news.replaceChildren(...won.map(({ id, level }) => h("p", { class: `medal-up medal-${level}` }, icon("Medal", 22), `New ${medalName(level)} medal: ${categoryById.get(id).name}`)));
    if (won.length) { sfx.win(); confetti(main, 30); }
  }).catch(() => {});
}
