// English Challenge: short solo rounds. The questions come from the lessons, and every answer is explained.
import { api } from "../api.js";
import { h, mount, toast } from "../dom.js";
import { icon } from "../icons.js";
import { scene } from "../mascot.js";
import { correctText } from "../exercises.js";
import { runPlayer } from "./player.js";

const MODES = {
  classic: ["Target", "Classic", "Ten questions near your level, with no hurry."],
  time: ["Timer", "Against the clock", "Sixty seconds. The clock stops while you read the explanation."],
  ladder: ["TrendingUp", "Ladder", "From A1 to C2, and you have three lives."],
};
const remembered = () => { try { return localStorage.getItem("challenge-category") || "mixed"; } catch { return "mixed"; } };

export async function challengeView(root, ctx) {
  const stats = await api("/challenge");
  let category = stats.categories.some((c) => c.id === remembered()) ? remembered() : "mixed";
  const percent = (c) => Math.round((c.correct / c.played) * 100);
  const chips = [{ id: "mixed", name: "Surprise me" }, ...stats.categories].map((c) => h("button", {
    class: "tag chip-btn", type: "button", "aria-pressed": String(c.id === category),
    onClick: (e) => { category = c.id; try { localStorage.setItem("challenge-category", c.id); } catch { /* not kept */ } chips.forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); },
  }, c.name));
  const played = stats.categories.filter((c) => c.played >= 5).sort((a, b) => percent(b) - percent(a));
  mount(root,
    h("h1", { class: "title" }, "English Challenge"),
    h("p", { class: "muted" }, "Quick rounds with questions from the lessons. What you miss comes back in your Daily Review."),
    h("section", { class: "block" }, h("h2", {}, "1. Pick a category"), h("div", { class: "tags wrap", role: "group", "aria-label": "Category" }, chips)),
    h("section", { class: "block" }, h("h2", {}, "2. Choose how to play"), h("ul", { class: "rows" }, Object.entries(MODES).map(([id, [name, title, text]]) =>
      h("li", {}, h("button", { class: "row row-btn", type: "button", onClick: () => play(ctx, id, category) },
        h("span", { class: "row-icon" }, icon(name, 26)), h("span", { class: "row-text" }, h("b", {}, title), h("small", {}, text)),
        stats.best[id] ? h("span", { class: "best" }, h("small", {}, "Best"), h("b", {}, stats.best[id])) : icon("ChevronRight", 22)))))),
    played.length ? h("section", { class: "block" }, h("h2", {}, "Your categories"), h("ul", { class: "skills" }, played.map((c) =>
      h("li", {}, h("span", {}, c.name), h("div", { class: "progress-track" }, h("div", { class: "progress-fill", style: `width:${percent(c)}%` })), h("b", {}, `${percent(c)}%`)))),
      h("p", { class: "muted" }, `${stats.games} ${stats.games === 1 ? "round" : "rounds"} played · longest streak ${stats.bestStreak}`)) : null);
}

async function play(ctx, mode, category) {
  const root = document.getElementById("app");
  let game;
  try { game = await api("/challenge", { mode, category }); } catch (e) { return toast(e.message); }
  const queue = [...game.items];
  const answers = [];
  const missed = [];
  let streak = 0;
  let lives = game.lives || 0;
  let left = game.seconds || 0;
  let timer = null;
  let running = false;

  const clock = h("b", { class: "game-stat", role: "timer" });
  const hearts = h("b", { class: "game-stat lives" });
  const fire = h("b", { class: "game-stat fire" });
  const draw = () => {
    clock.replaceChildren(icon("Timer", 20), `${left}s`);
    clock.classList.toggle("low", left <= 10);
    hearts.replaceChildren(...Array.from({ length: game.lives || 0 }, (_, i) => { const s = icon("Heart", 20); if (i >= lives) s.classList.add("lost"); return s; }), h("span", { class: "sr" }, `${lives} lives left`));
    fire.replaceChildren(icon("Flame", 20), String(streak), h("span", { class: "sr" }, " in a row"));
  };
  draw();
  const stop = () => { clearInterval(timer); timer = null; };
  window.addEventListener("hashchange", stop, { once: true });

  const source = {
    next: () => (game.lives && lives === 0 ? null : queue.shift() || null),
    progress: () => answers.length / game.items.length,
    label: (ex) => ({ "phrasal-verbs": "Phrasal verbs", "real-life": "Real-life English", sentences: "Sentence building", advanced: "Advanced English" }[ex.category] || ex.category[0].toUpperCase() + ex.category.slice(1)),
    record(ex, ok, { response }) {
      answers.push({ id: ex.id, response });
      streak = ok ? streak + 1 : 0;
      if (!ok) { missed.push(ex); lives = Math.max(0, lives - 1); }
    },
  };
  const game$ = runPlayer({
    root, source, hints: false,
    header: h("div", { class: "game-bar" }, game.seconds ? clock : null, game.lives ? hearts : null, fire),
    onShow: () => { running = true; },
    onCheck: () => { running = false; draw(); },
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

function result(root, ctx, { mode, category, missed, res }) {
  root.onkeydown = null;
  ctx.refresh().catch(() => {});
  const good = res && res.correct / res.total >= 0.6;
  mount(root, h("main", { class: `result ${good ? "good" : "retry"}` },
    h("div", { class: "result-scene" }, scene(good ? "bonk" : "taunt")),
    h("h1", {}, !res ? "Time ran out" : res.correct === res.total ? "Perfect round" : good ? "Well played" : "Good practice"),
    res ? h("p", { class: "score-big" }, `${res.correct} / ${res.total}`) : h("p", {}, "You did not answer any question this time."),
    res ? h("ul", { class: "result-lines" }, h("li", {}, `Longest streak: ${res.bestStreak}`), h("li", {}, `+${res.gained} XP`)) : null,
    missed.length ? h("section", { class: "block" }, h("h2", {}, "Worth another look"), h("ul", { class: "missed" }, missed.map((m) =>
      h("li", {}, h("p", {}, m.q || m.say), h("b", {}, correctText(m)), h("small", {}, m.why)))), h("p", { class: "muted" }, "They will be in your Daily Review tomorrow.")) : null,
    h("div", { class: "stack" },
      h("button", { class: "key key-primary wide", type: "button", onClick: () => play(ctx, mode, category) }, "Play again"),
      h("button", { class: "key key-quiet wide", type: "button", onClick: () => ctx.go("#/challenge") }, "Change the round"))));
}
