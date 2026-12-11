import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/game.css";
import { api } from "./api.js";
import { h, mount, toast } from "./dom.js";
import { icon } from "./icons.js";
import { authView } from "./views/auth.js";
import { homeView, pathView, practiceView, progressView, rankView, meView } from "./views/tabs.js";
import { lessonView, diagnosticView } from "./views/flows.js";
import { speakingView, writingView, songsView, songAddView, songView } from "./views/labs.js";
import { phrasalView } from "./views/phrasal.js";
import { shadowingView, shadowItemView } from "./views/shadowing.js";
import { adminView } from "./views/admin.js";
import { installLookup } from "./lookup.js";
import { listeningView, examsView, examView } from "./views/exams.js";
import { stopSpeaking } from "./audio.js";
import { loadingScene } from "./mascot.js";

const root = document.getElementById("app");
const ctx = {
  me: null,
  go: (hash) => { if ((location.hash || "#/home") === hash) route(); else location.hash = hash; },
  async refresh() {
    this.me = await api("/me");
    return this.me;
  },
};

// Phones get the five places used every day; wider screens show the whole app in a side menu.
const TABS = [
  ["home", "Home", "House"],
  ["path", "Learn", "Route"],
  ["review", "Review", "RotateCcw"],
  ["practice", "Practice", "Dumbbell"],
  ["progress", "Progress", "ChartColumn"],
];
const MENU = [
  [null, [["home", "Home", "House"], ["path", "Learning path", "Route"], ["review", "Daily review", "RotateCcw"]]],
  ["Words", [["vocabulary", "Vocabulary", "BookOpen"], ["phrasal-verbs", "Phrasal verbs", "Layers"]]],
  ["Skills", [["speaking", "Speaking", "Mic"], ["listening", "Listening", "Headphones"], ["writing", "Writing", "PenLine"], ["shadowing", "Shadowing", "AudioLines"], ["exams", "Exams", "GraduationCap"], ["songs", "Songs", "Music"]]],
  ["Play", [["challenge", "English Challenge", "Swords"]]],
  [null, [["progress", "Progress", "ChartColumn"], ["me", "Profile", "User"]]],
];
// Where each screen belongs, so the menu always shows where you are.
const PARENT = { card: ["phrasal-verbs", "practice"], phrasal: ["phrasal-verbs", "practice"], song: ["songs", "practice"], "song-add": ["songs", "practice"], exam: ["exams", "practice"], shadow: ["shadowing", "practice"], rank: ["progress", "progress"], me: ["me", "progress"] };
const PRACTICE = ["vocabulary", "phrasal-verbs", "speaking", "listening", "writing", "shadowing", "exams", "songs", "challenge"];

// After a new version is published, a page left open asks for files that no longer exist. One reload brings the new ones.
const lazy = (load) => async () => {
  try { return await load(); } catch {
    const last = Number(sessionStorage.getItem("upword-reloaded")) || 0;
    if (!navigator.onLine || Date.now() - last < 60000) throw new Error("This screen could not load. Check your connection and try again.");
    sessionStorage.setItem("upword-reloaded", String(Date.now()));
    location.reload();
    return new Promise(() => {});
  }
};
const course = lazy(() => import("./views/course.js"));
const placement = lazy(() => import("./views/placement.js"));
const challenge = lazy(() => import("./views/challenge.js"));
// Pages with the menu around them.
const PAGES = {
  home: homeView, path: pathView, practice: practiceView, progress: progressView, rank: rankView, me: meView,
  vocabulary: async (...a) => (await course()).libraryView(a[0], a[1], "vocabulary"),
  "phrasal-verbs": async (...a) => (await course()).libraryView(a[0], a[1], "phrasal-verbs"),
  card: async (...a) => (await course()).cardView(...a),
  challenge: async (...a) => (await challenge()).challengeView(...a),
};
// Tasks with their own header and back button: the bottom bar would only distract.
const LABS = { speaking: speakingView, listening: listeningView, exams: examsView, exam: examView, writing: writingView, songs: songsView, "song-add": songAddView, song: songView, phrasal: phrasalView, shadowing: shadowingView, shadow: shadowItemView };
// Full screen, one thing at a time.
const FOCUS = {
  lesson: async (...a) => { await course(); return lessonView(...a); }, "quick-check": diagnosticView,
  diagnostic: async (...a) => (await placement()).placementView(...a),
  learn: async (...a) => (await course()).learnView(...a),
  review: async (...a) => (await course()).dailyReviewView(...a),
};

function shell(name, body, { lab = false } = {}) {
  const [inMenu, inTabs] = PARENT[name] || [name, PRACTICE.includes(name) ? "practice" : name];
  const due = (ctx.me?.course?.due || 0) + (ctx.me?.dueCount || 0);
  const item = ([target, label, pic], active, cls) => h("a", { href: `#/${target}`, class: cls, "aria-current": target === active ? "page" : undefined },
    icon(pic, cls === "tab" ? 24 : 20), h("span", {}, label), target === "review" && due ? h("b", { class: "due" }, due, h("span", { class: "sr" }, " due")) : null);
  return h("div", { class: `shell${lab ? " shell-lab" : ""}` },
    h("a", { class: "skip", href: "#main", onClick: (e) => { e.preventDefault(); document.getElementById("main").focus(); } }, "Skip to content"),
    h("nav", { class: "sidebar", "aria-label": "All sections" }, h("a", { class: "brand-mark", href: "#/home" }, "Upword"),
      MENU.map(([title, items]) => h("div", { class: "menu-group" }, title ? h("p", {}, title) : null, items.map((i) => item(i, inMenu, "menu-item"))))),
    h("div", { id: "main", class: lab ? "lab-page" : "page", role: lab ? undefined : "main", tabindex: "-1" }, body),
    lab ? null : h("nav", { class: "tabbar", "aria-label": "Main navigation" }, TABS.map((i) => item(i, inTabs, "tab"))));
}

async function route() {
  stopSpeaking();
  // The exercise player listens for Enter here. Leaving it on would press buttons on other screens.
  root.onkeydown = null;
  const hash = location.hash || "#/home";
  const [, name, raw] = hash.split("/");
  // Owner tools must open while logged out: that is when a password is forgotten.
  if (name === "admin") return adminView(root);
  if (!ctx.me) {
    mount(root, loadingScene());
    try { await ctx.refresh(); } catch { ctx.me = null; }
  }
  if (!ctx.me) return authView(root, ctx);

  let arg = raw;
  try { arg = raw && decodeURIComponent(raw); } catch { /* keep it as it came */ }
  const own = (table) => (Object.hasOwn(table, name) ? table[name] : null);
  const view = own(PAGES) || own(LABS);
  try {
    if (view) {
      const body = h("div", { class: "page-body" });
      mount(root, shell(name, body, { lab: Boolean(own(LABS)) }));
      window.scrollTo(0, 0);
      await view(body, ctx, arg);
    } else if (own(FOCUS)) await FOCUS[name](root, ctx, arg);
    else ctx.go("#/home");
  } catch (e) {
    toast(e.message);
    if (name !== "home") ctx.go("#/home");
  }
}

window.addEventListener("hashchange", route);
installLookup();
window.addEventListener("unauthorized", () => { ctx.me = null; route(); });
route();

if ("serviceWorker" in navigator && import.meta.env.PROD) navigator.serviceWorker.register("/sw.js");
