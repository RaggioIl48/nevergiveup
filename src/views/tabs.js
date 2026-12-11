import { api } from "../api.js";
import { h } from "../dom.js";
import { icon } from "../icons.js";
import { scene, storyLine } from "../mascot.js";
import { writingPrompts } from "../../content/labs.js";
import { SECTIONS } from "../../content/placement/scale.js";
import { phrasalOfDay } from "../../content/phrasal-verbs.js";

const ago = (iso) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return min < 1 ? "just now" : min < 60 ? `${min} min ago` : new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// Whether the server is really keeping accounts: green once the backup has been written, red with the reason
// when it cannot be. Shown on Home and Profile so a broken backup is never silent.
function saveStatus(health) {
  const b = health?.backup;
  if (!b) return h("span", { class: "save-pill unknown" }, "Save status unknown");
  if (b.problem) return h("a", { class: "save-pill bad", href: "#/me", title: b.problem }, icon("AlertCircle", 14), "Not saved");
  if (b.lastSavedAt) return h("span", { class: "save-pill ok", title: new Date(b.lastSavedAt).toLocaleString() }, icon("Check", 14), `Saved · ${ago(b.lastSavedAt)}`);
  return h("span", { class: "save-pill unknown" }, "Saving…");
}

function stats(me, health) {
  const pct = Math.min(100, Math.round((me.todayXp / me.dailyGoal) * 100));
  return h("header", { class: "stats" },
    h("div", { class: "chip streak" }, icon("Flame", 22), h("b", {}, me.streak), h("span", { class: "sr" }, " day streak")),
    h("div", { class: "chip xp" }, icon("Zap", 22), h("b", {}, me.xp), h("span", { class: "sr" }, " XP")),
    h("div", { class: "save-slot" }, saveStatus(health)),
    h("div", { class: "goal" },
      h("div", { class: "goal-label" }, icon("Target", 18), `Today's goal: ${Math.min(me.todayXp, me.dailyGoal)}/${me.dailyGoal} XP`),
      h("div", { class: "progress-track", role: "progressbar", "aria-valuenow": String(pct), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": "Daily goal" }, h("div", { class: "progress-fill", style: `width:${pct}%` }))));
}

const SKILLS = {
  vocabulary: ["Vocabulary", "#/vocabulary"], grammar: ["Grammar", "#/path"], listening: ["Listening", "#/listening"], reading: ["Reading", "#/exams"],
  writing: ["Writing", "#/writing"], speaking: ["Speaking", "#/speaking"], production: ["Using it yourself", "#/phrasal-verbs"],
};
const lessonHref = (l) => (l.kind === "course" ? `#/learn/${l.id}` : `#/lesson/${l.id}`);
const bar = (percent, label) => h("div", { class: "progress-track", role: "progressbar", "aria-valuenow": String(percent), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": label }, h("div", { class: "progress-fill", style: `width:${percent}%` }));
const share = (done, total) => (total ? Math.round((done / total) * 100) : 0);

export async function homeView(root, ctx) {
  const [me, health] = await Promise.all([ctx.refresh(), api("/health").catch(() => null)]);
  const { next, level, states, skills } = me.course;
  const due = me.course.due + me.dueCount;
  const known = states.usable + states.mastered;
  root.append(stats(me, health));
  // One clear next step. Review comes first because a forgotten word costs more than a delayed lesson.
  root.append(h("section", { class: "focus-card" },
    h("div", { class: "focus-head" }, h("small", {}, due ? "Daily review" : "Up next"), h("span", { class: "focus-level" }, due ? `${Math.max(2, Math.round(Math.min(due, 22) * 0.5))} min` : next?.level || level.level)),
    h("h2", {}, due ? `${due} ${due === 1 ? "thing" : "things"} to remember today` : next ? next.title : "You finished every open lesson"),
    h("p", {}, due ? "Words, phrasal verbs and grammar that you are about to forget." : next ? next.goal : "Play a challenge round or practise speaking."),
    h("a", { class: "key key-primary wide", href: due ? "#/review" : next ? lessonHref(next) : "#/challenge" }, due ? "Start the review" : next ? "Start the lesson" : "Play a round")));
  if (due && next) root.append(h("a", { class: "row", href: lessonHref(next) }, h("span", { class: "row-icon" }, icon("Play", 24)), h("span", { class: "row-text" }, h("small", {}, `Continue · ${next.unit}`), h("b", {}, next.title)), icon("ChevronRight", 22)));
  if (!me.user.level) root.append(h("a", { class: "row", href: "#/diagnostic" }, h("span", { class: "row-icon" }, icon("Target", 24)), h("span", { class: "row-text" }, h("b", {}, "Find my level"), h("small", {}, "A TOEFL-style test of your four skills, or a 5-minute check")), icon("ChevronRight", 22)));

  root.append(h("div", { class: "home-grid" },
    h("a", { class: "tile big", href: `#/path/${level.level}` }, h("small", {}, `Level ${level.level}`), h("b", {}, `${level.done} of ${level.total} lessons`), bar(share(level.done, level.total), `Level ${level.level} progress`)),
    h("a", { class: "tile big", href: "#/progress" }, h("small", {}, "You can use"), h("b", {}, `${known} ${known === 1 ? "expression" : "expressions"}`), h("span", { class: "muted" }, `${states.recognised + states.learning} more on the way`)),
    h("a", { class: "tile big", href: "#/challenge" }, h("small", {}, "English Challenge"), h("b", {}, "Digital Culture"), h("span", { class: "muted" }, "Play about the internet, games, movies, music, science and more"))));

  if (skills.length >= 2) {
    const best = skills[0], weak = skills.at(-1);
    root.append(h("section", { class: "block" }, h("h2", {}, "How you are doing"), h("div", { class: "duo" },
      h("div", { class: "tile" }, h("small", {}, "Strongest"), h("b", {}, SKILLS[best.skill]?.[0] || best.skill), h("span", { class: "muted" }, `${best.percent}% right`)),
      h("a", { class: "tile", href: SKILLS[weak.skill]?.[1] || "#/path" }, h("small", {}, "Needs practice"), h("b", {}, SKILLS[weak.skill]?.[0] || weak.skill), h("span", { class: "muted" }, `${weak.percent}% right`)))));
  }
  const pv = phrasalOfDay();
  root.append(h("a", { class: "pv-tile", href: "#/phrasal", "aria-label": `Phrasal verb of the day: ${pv.pv}` }, icon("BookOpen", 18), h("small", {}, "Phrasal of the day"), h("b", {}, pv.pv), icon("ChevronRight", 18)));
  const chapter = Math.floor(Object.keys(me.progress).length / 3) % 10;
  root.append(h("section", { class: "story-card" }, scene("idle"), h("div", {}, h("small", {}, `Chapter ${chapter + 1} · Wulf vs Pingo`), h("p", {}, storyLine(chapter)))));
}

// One level at a time: the whole map at once would only overwhelm.
export async function pathView(root, ctx, wanted) {
  const { levels, next } = await api("/course");
  const mine = levels.find((l) => l.level === String(ctx.me.user.level || "A1").slice(0, 2)) || levels[0];
  const shown = levels.find((l) => l.level === wanted) || levels.find((l) => l.level === next?.level) || mine;
  root.append(h("h1", { class: "title" }, "Learning path"),
    h("nav", { class: "levels", "aria-label": "Levels" }, levels.map((l) => h("a", { href: `#/path/${l.level}`, class: l.level === mine.level ? "mine" : "", "aria-current": l === shown ? "true" : undefined, "aria-label": `${l.level}: ${l.done} of ${l.total} lessons done` }, h("b", {}, l.level), h("small", {}, `${l.done}/${l.total}`)))),
    bar(share(shown.done, shown.total), `${shown.level} progress`));
  const current = shown.units.find((u) => u.lessons.some((l) => l.id === next?.id)) || shown.units.find((u) => u.lessons.some((l) => l.state === "open")) || shown.units[0];
  for (const unit of shown.units) {
    const done = unit.lessons.filter((l) => l.state === "done").length;
    root.append(h("details", { class: "unit", open: unit === current },
      h("summary", { class: "unit-head" },
        h("span", { class: "unit-title" }, h("b", {}, unit.title), h("small", {}, unit.kind === "course" ? unit.goal : `Practice · ${unit.goal}`)),
        h("span", { class: "unit-count" }, `${done}/${unit.lessons.length}`), icon("ChevronRight", 20)),
      h("ol", { class: "path" }, unit.lessons.map((lesson) => {
        const open = lesson.state !== "locked";
        const status = lesson.state === "done" ? `Done: ${lesson.best}%` : open ? "Available" : "Locked. Finish the one before it first";
        return h("li", {}, h(open ? "a" : "div", { class: `path-item ${lesson.state}`, href: open ? lessonHref(lesson) : undefined },
          h("span", { class: `node ${lesson.state}` }, icon(lesson.state === "done" ? "Check" : open ? "Play" : "Lock", 20)),
          h("span", { class: "node-title" }, lesson.title, h("small", {}, lesson.goal), h("span", { class: "sr" }, `. ${status}`)),
          h("span", { class: "node-best" }, lesson.best != null ? `${lesson.best}%` : open ? `${lesson.minutes} min` : "")));
      }))));
  }
}

const STATE_TEXT = [
  ["mastered", "Mastered", "you produced it and still knew it weeks later"], ["usable", "Usable", "you recall it and use it in different contexts"],
  ["recognised", "Recognised", "you understand it when you see or hear it"], ["learning", "Learning", "you still miss it"],
];

export async function progressView(root, ctx) {
  const [me, path] = await Promise.all([ctx.refresh(), api("/course")]);
  const { states, skills, concepts } = me.course;
  const seen = STATE_TEXT.reduce((n, [k]) => n + states[k], 0);
  root.append(h("h1", { class: "title" }, "Progress"),
    h("p", { class: "muted" }, "What you have shown you can do, not how many points you have."),
    h("section", { class: "block" }, h("h2", {}, "Words and structures"),
      h("p", {}, `${seen} of ${concepts} started`),
      h("div", { class: "state-bar", "aria-hidden": "true" }, STATE_TEXT.map(([k]) => h("i", { class: `state-${k}`, style: `flex-grow:${states[k]}` })), h("i", { class: "state-new", style: `flex-grow:${concepts - seen}` })),
      h("ul", { class: "state-list" }, STATE_TEXT.map(([k, name, text]) => h("li", {}, h("i", { class: `dot state-${k}` }), h("span", {}, h("b", {}, name), h("small", {}, text)), h("b", {}, states[k]))))),
    h("section", { class: "block" }, h("h2", {}, "Skills, last 28 days"),
      skills.length ? h("ul", { class: "skills" }, skills.map((s) => h("li", {}, h("span", {}, SKILLS[s.skill]?.[0] || s.skill), bar(s.percent, SKILLS[s.skill]?.[0] || s.skill), h("b", {}, `${s.percent}%`))))
        : h("p", { class: "muted" }, "Finish a lesson and your strong and weak skills will appear here.")),
    h("section", { class: "block" }, h("h2", {}, "Levels"), h("ul", { class: "skills" }, path.levels.map((l) =>
      h("li", {}, h("a", { href: `#/path/${l.level}` }, l.level), bar(share(l.done, l.total), `${l.level} lessons`), h("b", {}, `${l.done}/${l.total}`))))),
    weekChart(me),
    h("ul", { class: "rows" },
      h("li", {}, h("a", { class: "row", href: "#/rank" }, h("span", { class: "row-icon" }, icon("Trophy", 24)), h("span", { class: "row-text" }, h("b", {}, "Weekly leaderboard"), h("small", {}, "Activity of everyone in the last 7 days")), icon("ChevronRight", 22))),
      h("li", {}, h("a", { class: "row", href: "#/me" }, h("span", { class: "row-icon" }, icon("User", 24)), h("span", { class: "row-text" }, h("b", {}, "Profile"), h("small", {}, "Level check, writing history and log out")), icon("ChevronRight", 22)))));
}

function weekChart(me) {
  const max = Math.max(30, ...me.week.map((d) => d.xp));
  return h("section", { class: "block" }, h("h2", {}, "This week"),
    h("ul", { class: "week" }, me.week.map((d) =>
      h("li", {}, h("div", { class: "bar", role: "img", "aria-label": `${d.xp} XP on ${d.day}` }, h("div", { class: "bar-fill", style: `height:${Math.round((d.xp / max) * 100)}%` })), h("small", {}, ["S", "M", "T", "W", "T", "F", "S"][new Date(`${d.day}T12:00:00`).getDay()])))));
}

export async function practiceView(root) {
  const rows = [
    ["#/challenge", "Swords", "English Challenge", "Digital Culture: quick rounds in sixteen categories"],
    ["#/phrasal-verbs", "Layers", "Phrasal verbs", "Every meaning on its own card"],
    ["#/vocabulary", "BookOpen", "Vocabulary", "Collocations, idioms, expressions and false friends"],
    ["#/speaking", "MessageCircle", "Speaking", "TOEFL/IELTS-style prompts with prep time"],
    ["#/shadowing", "AudioLines", "Shadowing", "Repeat real voices sentence by sentence"],
    ["#/listening", "Headphones", "Listening", "Free practice with real and synthetic voices"],
    ["#/exams", "Headphones", "Listening exams", "Timed TOEFL, IELTS and Cambridge style tests"],
    ["#/songs", "Music", "Songs", "Fill in the missing words of real songs"],
    ["#/writing", "PenLine", "Writing", "Write on paper or screen and get feedback"],
  ];
  root.append(h("h1", { class: "title" }, "Practice"),
    h("ul", { class: "rows" }, rows.map(([href, name, title, text]) =>
      h("li", {}, h("a", { class: "row", href }, h("span", { class: "row-icon" }, icon(name, 28)), h("span", { class: "row-text" }, h("b", {}, title), h("small", {}, text)), icon("ChevronRight", 22))))));
}

export async function rankView(root, ctx) {
  const { rows } = await api("/leaderboard");
  root.append(h("h1", { class: "title" }, "Weekly leaderboard"),
    h("p", { class: "muted" }, "XP earned in the last 7 days."),
    h("ol", { class: "board" }, rows.map((r, i) =>
      h("li", { class: r.you ? "you" : "" }, h("span", { class: "pos" }, i + 1), h("span", { class: "who" }, r.name, r.level ? h("small", {}, ` · ${r.level}`) : null), h("b", {}, `${r.xp} XP`)))));
}

const SKILL_NAMES = { grammar: "Grammar", vocab: "Vocabulary", reading: "Reading", listening: "Listening" };

export async function meView(root, ctx) {
  const me = await ctx.refresh();
  const { entries } = await api("/writing");
  const health = await api("/health").catch(() => null);
  const test = (await api("/placement").catch(() => ({ results: [] }))).results.find((r) => r.counted);
  const saving = health?.backup?.problem
    ? h("p", { class: "storage-warn", role: "status" }, h("b", {}, "Accounts are not being saved. "), health.backup.problem)
    : "";
  root.append(
    saving,
    h("h1", { class: "title" }, me.user.name),
    h("p", { class: "muted" }, me.user.level ? `Estimated level: ${me.user.level}` : "Not assessed yet"),
    stats(me, health),
    weekChart(me),
    test ? h("section", { class: "block" }, h("h2", {}, "Your four skills"),
      h("ul", { class: "skills" }, Object.entries(SECTIONS).filter(([id]) => test.sections[id]).map(([id, { name }]) =>
        h("li", {}, h("span", {}, name), h("div", { class: "progress-track" }, h("div", { class: "progress-fill", style: `width:${Math.round(((test.sections[id].score - 1) / 5) * 100)}%` })), h("b", {}, test.sections[id].cefr)))))
    : me.user.skills ? h("section", { class: "block" }, h("h2", {}, "Skill breakdown"),
      h("ul", { class: "skills" }, Object.entries(me.user.skills).map(([k, v]) =>
        h("li", {}, h("span", {}, SKILL_NAMES[k] || k), h("div", { class: "progress-track" }, h("div", { class: "progress-fill", style: `width:${v}%` })), h("b", {}, `${v}%`))))) : "",
    h("section", { class: "block" }, h("h2", {}, "Recent writing"),
      entries.length ? h("ul", { class: "history" }, entries.slice(0, 5).map((e) => h("li", {}, `${writingPrompts.find((p) => p.id === e.promptId)?.type ?? "Text"} · ${e.words} words · ${e.score ? `score ${e.score}` : "not graded"}`))) : h("p", { class: "muted" }, "No saved writing yet.")),
    h("div", { class: "stack" },
      h("a", { class: "key key-quiet wide", href: "#/diagnostic" }, icon("Target", 20), me.user.level ? "Level test and results" : "Find my level"),
      h("button", { class: "key key-quiet wide", type: "button", onClick: async () => { await api("/logout", {}); ctx.me = null; ctx.go("#/home"); } }, icon("LogOut", 20), "Log out")));
}
