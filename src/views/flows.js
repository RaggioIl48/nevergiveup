import { api } from "../api.js";
import { h, mount } from "../dom.js";
import { scene } from "../mascot.js";
import { runPlayer, lessonSource, diagnosticSource } from "./player.js";
import { lessonIndex, diagnostic, lessonOrder, drawLesson } from "../../content/index.js";
import { lessonBriefs } from "../../content/lesson-briefs.js";
import { DIAGNOSTIC_LENGTH } from "../../content/diagnostic.js";

function resultScreen(root, { title, lines, primary, secondary, tone = "good" }) {
  mount(root, h("main", { class: `result ${tone}` },
    h("div", { class: "result-scene" }, scene(tone === "good" ? "bonk" : "taunt")),
    h("h1", {}, title),
    h("ul", { class: "result-lines" }, lines.map((l) => h("li", {}, l))),
    h("div", { class: "stack" }, primary, secondary)));
}

export async function lessonView(root, ctx, id) {
  const lesson = lessonIndex.get(id);
  if (!lesson) return ctx.go("#/home");
  const source = lessonSource(drawLesson(lesson));
  const exit = () => ctx.go("#/path");
  // These lessons used to start with questions. Now the rule comes first.
  const brief = lessonBriefs[id];
  const { teach } = await import("./course.js");
  const panel = h("article", { class: "learn-card" },
    h("ul", { class: "points" }, brief.points.map(([rule, example]) => h("li", {}, h("p", {}, rule), h("p", { class: "point-example" }, example)))),
    h("div", { class: "watch" }, h("h3", {}, "Watch out"), h("p", {}, brief.watch)));
  teach(root, { title: lesson.title, goal: brief.goal, panels: [panel], onExit: exit, onDone: () => runPlayer({
    root, source, onExit: exit,
    onFinish: async () => {
      try {
        const res = await api("/lesson", { lessonId: id, results: source.results() });
        ctx.me = res;
        const next = lessonOrder[lessonOrder.indexOf(id) + 1];
        resultScreen(root, {
          title: res.mastered ? "Lesson mastered" : "Not mastered yet",
          tone: res.mastered ? "good" : "retry",
          lines: [`First-try score: ${res.score}%`, `+${res.gained} XP`, res.mastered ? "Next lesson unlocked." : "Score 80% to move on. Review and try again."],
          primary: res.mastered && next
            ? h("a", { class: "key key-primary wide", href: `#/lesson/${next}` }, "Next lesson")
            : h("a", { class: "key key-primary wide", href: `#/lesson/${id}` }, "Retry lesson"),
          secondary: h("a", { class: "key key-quiet wide", href: "#/path" }, "Back to the path"),
        });
      } catch (e) {
        resultScreen(root, { title: "Could not save", tone: "retry", lines: [e.message], primary: h("a", { class: "key key-primary wide", href: "#/home" }, "Back") });
      }
    },
  }) });
}

export async function diagnosticView(root, ctx) {
  mount(root, h("main", { class: "intro" },
    h("h1", {}, "Quick check"),
    h("p", {}, `${DIAGNOSTIC_LENGTH} adaptive questions: get one right and they get harder. Answers are revealed at the end.`),
    h("p", { class: "muted" }, "It gives you a provisional level from grammar, vocabulary, reading and listening. Choose your best answer. If you have no idea, pick any option and continue."),
    h("div", { class: "stack" },
      h("button", { class: "key key-primary wide", type: "button", id: "go" }, "Start"),
      h("a", { class: "key key-quiet wide", href: "#/diagnostic" }, "See the full level test"))));
  document.getElementById("go").addEventListener("click", () => {
    const source = diagnosticSource(diagnostic, DIAGNOSTIC_LENGTH);
    runPlayer({
      root, source, quiet: true, onExit: () => ctx.go("#/home"),
      onFinish: async () => {
        try {
          const res = await api("/diagnostic", { results: source.results() });
          await ctx.refresh();
          resultScreen(root, {
            title: `Your estimated level: ${res.level}`,
            lines: ["This is a provisional estimate. The full level test also measures your writing and speaking.", "Every level up to yours is now open, so you can start there or go back to fill gaps."],
            primary: h("a", { class: "key key-primary wide", href: "#/path" }, "View my path"),
          });
        } catch (e) {
          resultScreen(root, { title: "Could not save", tone: "retry", lines: [e.message], primary: h("a", { class: "key key-primary wide", href: "#/home" }, "Back") });
        }
      },
    });
  });
}
