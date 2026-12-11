// Digital Culture: the pieces of English Challenge that belong to it. The questions arrive with each round;
// the browser only knows the names of the categories and topics.
import { api } from "../api.js";
import { h, mount, toast } from "../dom.js";
import { icon } from "../icons.js";
import { speak } from "../audio.js";
import { correctText } from "../exercises.js";
import { CATEGORIES, GROUPS, groupOf, categoryById } from "../../content/digital/categories.js";
import { medalOf, medalName, nextMedal } from "../game/medals.js";

export { categoryById, pointsFor } from "../../content/digital/categories.js";
const TYPE = { pv: "phrasal verb", collocation: "collocation", expression: "expression" };
const meter = (percent, label) => h("div", { class: "progress-track", role: "progressbar", "aria-valuenow": String(percent), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": label }, h("div", { class: "progress-fill", style: `width:${percent}%` }));

// Category tiles, in the two worlds, each with its medal. The wheel (src/game/wheel.js) is another way to choose; this grid always works.
export function categoryGrid(stats, chosen, onPick) {
  const status = h("p", { class: "sr", "aria-live": "polite" });
  const tiles = new Map();
  const pick = (id) => { tiles.forEach((el, key) => el.setAttribute("aria-pressed", String(key === id))); onPick(id); };
  const medalFor = (right) => {
    const level = medalOf(right);
    const next = nextMedal(right);
    return h("span", { class: `medal medal-${level}`, role: "img", "aria-label": `${medalName(level)}${next ? `. ${next.need - right} more right answers for ${next.name}` : ""}` },
      [0, 1, 2].map((i) => { const star = icon("Star", 14); if (i < level) star.classList.add("on"); return star; }));
  };
  const tile = (id, name, pic, small, percent, right) => {
    const el = h("button", { class: `cat cat-${id}`, type: "button", "aria-pressed": String(id === chosen), onClick: () => pick(id) },
      h("span", { class: "cat-icon" }, icon(pic, 26)), h("b", {}, name), h("small", {}, small), right == null ? null : medalFor(right),
      percent == null ? null : h("i", { class: "cat-bar", "aria-hidden": "true" }, h("i", { style: `width:${percent}%` })));
    tiles.set(id, el);
    return el;
  };
  const group = ([id, title]) => [
    h("h3", { class: "cat-group", "data-group": id }, title),
    h("div", { class: "cats", "data-group": id, role: "group", "aria-label": title }, CATEGORIES.filter((c) => groupOf(c) === id).map((c) => {
      const s = stats.categories.find((x) => x.id === c.id);
      return tile(c.id, c.name, c.icon, s.answered ? `${s.right} of ${s.total} known` : `${s.total} questions`, Math.round((s.right / s.total) * 100), s.right);
    })),
  ];
  const all = h("div", { class: "cats", role: "group", "aria-label": "Everything" }, tile("digital", "All categories", "Layers", "A bit of everything"));
  const parts = [GROUPS.map(group), all, status];
  parts.mark = (id) => tiles.forEach((el, key) => el.setAttribute("aria-pressed", String(key === id))); // for whoever else picks, like the wheel
  return parts;
}

export function levelCard({ level, points, bestStreak, rounds, questions }) {
  const share = Math.min(100, Math.round((Math.min(level.right, level.need) / level.need) * 100));
  return h("section", { class: "level-card" },
    h("div", { class: "level-badge" }, h("small", {}, "Level"), h("b", {}, level.name)),
    h("div", { class: "level-text" },
      h("b", {}, level.top ? "You cleared every level" : `${level.right} right of ${level.answered} answered at ${level.name}`),
      meter(level.top ? 100 : share, `Progress in level ${level.name}`),
      h("small", {}, level.top ? "Keep playing to hold it." : `Next level: answer ${level.need} different ${level.name} questions with ${level.percent}% right.`)),
    h("ul", { class: "level-stats" }, [["Points", points], ["Best streak", bestStreak], ["Rounds", rounds], ["Questions", questions]].map(([name, n]) => h("li", {}, h("b", {}, n), h("small", {}, name)))));
}

export function dailyCard(daily, onPlay) {
  const streak = daily.streak ? `${daily.streak} ${daily.streak === 1 ? "day" : "days"} in a row` : "";
  return h("section", { class: "daily-card" },
    h("span", { class: "row-icon" }, icon("CalendarDays", 28)),
    h("div", { class: "row-text" }, h("b", {}, "Daily challenge"), h("small", {}, daily.done ? `Done: ${daily.correct} of ${daily.total}. A new one opens tomorrow.` : `${daily.total} questions, each from a different category.`), streak ? h("small", { class: "fire-text" }, streak) : null),
    daily.done ? icon("Check", 28) : h("button", { class: "key key-primary", type: "button", onClick: onPlay }, "Play"));
}

// One button per word. A word that is already in the review cannot be added twice, here or in the server.
function wordRow(w, known) {
  const button = h("button", { class: "word-add", type: "button", disabled: known.has(w.id), onClick: async () => {
    button.disabled = true;
    try {
      await api("/challenge/word", { id: w.id });
      known.add(w.id);
      button.replaceChildren(icon("Check", 18), "In your review");
    } catch (e) { button.disabled = false; toast(e.message); }
  } }, icon(known.has(w.id) ? "Check" : "Plus", 18), known.has(w.id) ? "In your review" : "Add to review");
  return h("li", { class: "word" },
    h("div", { class: "word-head" },
      h("button", { class: "icon-btn", type: "button", "aria-label": `Listen: ${w.term}`, onClick: () => speak(w.term) }, icon("Volume2", 20)),
      h("b", {}, w.term), h("span", { lang: "es" }, w.es), TYPE[w.type] ? h("small", {}, TYPE[w.type]) : null),
    h("p", {}, w.def), h("p", { class: "word-example" }, `“${w.example}”`), button);
}

// What a learner takes from one question, right or wrong.
export function afterAnswer(q, known) {
  return h("div", { class: "after" },
    q.es ? h("p", { class: "after-es", lang: "es" }, q.es) : null,
    h("section", {}, h("h3", {}, "New words"), h("ul", {}, q.words.map((w) => wordRow(w, known)))),
    h("p", { class: "after-ask" }, icon("Lightbulb", 20), h("span", {}, h("b", {}, "Your turn: "), q.ask, h("small", {}, " Say your answer aloud."))),
    q.source ? h("a", { class: "after-source", href: q.source.url, target: "_blank", rel: "noopener noreferrer" }, icon("ExternalLink", 16), q.source.name) : null);
}

const answerOf = (q) => (q.kind === "match" ? q.pairs.map(([a, b]) => `${a}: ${b}`).join(". ") : correctText(q));

// Every question whose last answer was wrong, with its explanation, and a round made of them.
export async function missedView(root, ctx, play) {
  const { items } = await api("/challenge/mistakes");
  let category = "digital";
  const list = h("ul", { class: "missed" });
  const retry = h("button", { class: "key key-primary wide", type: "button", onClick: () => play(ctx, "mistakes", category) }, "Try them again");
  const draw = () => list.replaceChildren(...items.filter((q) => category === "digital" || q.category === category).map((q) =>
    h("li", { class: `cat-${q.category}` }, h("small", { class: "cat-name" }, `${categoryById.get(q.category).short} · ${q.cefr} · ${q.topicName}`), q.text ? h("details", {}, h("summary", {}, "Read the text"), h("p", {}, q.text)) : null,
      h("p", {}, q.q), h("b", {}, answerOf(q)), h("small", {}, q.why), q.es ? h("small", { lang: "es" }, q.es) : null)));
  const ids = [...new Set(items.map((q) => q.category))];
  const chips = [["digital", "All"], ...ids.map((id) => [id, categoryById.get(id).short])].map(([id, name]) => h("button", { class: "tag chip-btn", type: "button", "aria-pressed": String(id === category), onClick: (e) => {
    category = id; chips.forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); draw();
  } }, name));
  draw();
  mount(root, h("a", { class: "back-link", href: "#/challenge" }, icon("ChevronLeft", 20), "English Challenge"),
    h("h1", { class: "title" }, "Missed questions"),
    items.length ? [h("p", { class: "muted" }, "A question leaves this list when you answer it well."), ids.length > 1 ? h("div", { class: "tags wrap", role: "group", "aria-label": "Category" }, chips) : null, retry, list]
      : [h("p", { class: "muted" }, "Nothing here. The questions you miss will wait for you on this page."), h("a", { class: "key key-primary wide", href: "#/challenge" }, "Play a round")]);
}
