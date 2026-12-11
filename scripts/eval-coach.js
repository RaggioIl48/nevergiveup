// Runs the regression and calibration answers through the real AI providers: npm run eval:coach
// Options: -- --runs=3 (each case three times) --pause=20 (seconds between calls, to respect free quotas).
// Keys come from the environment or from .env; nothing is written and no user data is sent.
import { pathToFileURL } from "node:url";
import { aiCoach } from "../server/coach.js";
import { CASES as REGRESSION, CALIBRATION } from "../test/speaking-cases.js";

const CASES = [...REGRESSION, ...CALIBRATION];

const normalize = (s) => (String(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z0-9']+/g) || []).join(" ");
const overlaps = (a, b) => ` ${normalize(a)} `.includes(` ${normalize(b)} `) || ` ${normalize(b)} `.includes(` ${normalize(a)} `);

// On an answer with real errors, an extra correction is printed for a human to judge but is not a false positive.
export function scoreCase(c, feedback) {
  const said = feedback.grammatical_errors.map((e) => e.said);
  const missed = c.errors.filter((e) => !said.some((s) => overlaps(s, e)));
  // The basic-grammar rule must lower the calibration answers that need it, and none of the others.
  const ruleOk = c.capped === undefined || Boolean(feedback.basic_grammar?.capped) === c.capped;
  return { falsePositives: c.errors.length ? [] : said, found: c.errors.length - missed.length, missed, levelOk: c.levels.includes(feedback.level), ruleOk };
}

export function verdict(scores) {
  const done = scores.filter((s) => !s.failed);
  const falsePositives = done.reduce((n, s) => n + s.falsePositives.length, 0);
  const found = done.reduce((n, s) => n + s.found, 0);
  const expected = done.reduce((n, s) => n + s.found + s.missed.length, 0);
  const levels = done.filter((s) => s.levelOk).length;
  const rules = done.filter((s) => s.ruleOk === false).length;
  const pass = rules === 0 && done.length > 0 && done.length === scores.length && falsePositives === 0 && found >= expected * 0.8 && levels >= done.length * 0.9;
  return { pass, rules, falsePositives, found, expected, levels, answered: done.length, total: scores.length };
}

const option = (name, fallback) => {
  const value = Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
};

async function main() {
  if (!aiCoach.available()) {
    console.error("No AI key found. Set GROQ_API_KEY, GEMINI_API_KEY or DEEPSEEK_API_KEY (in .env or the environment).");
    return 1;
  }
  const runs = Math.max(1, option("runs", 1));
  const pause = option("pause", 15) * 1000;
  // The coach does not report which model answered, so note the last successful request.
  let model = "";
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const res = await realFetch(url, init);
    if (res.ok && init?.body) model = JSON.parse(init.body).model || String(url).match(/models\/([^:]+)/)?.[1] || "unknown";
    return res;
  };

  const scores = [];
  const models = new Map();
  for (let run = 1; run <= runs; run += 1) {
    for (const c of CASES) {
      if (scores.length) await new Promise((r) => setTimeout(r, pause));
      try {
        const f = await aiCoach.review({ prompt: c.prompt, transcript: c.transcript, seconds: 30 });
        const s = scoreCase(c, f);
        scores.push(s);
        models.set(model, (models.get(model) || 0) + 1);
        const ok = !s.falsePositives.length && !s.missed.length && s.levelOk && s.ruleOk;
        console.log(`${ok ? "OK  " : "LOOK"} ${c.id.padEnd(20)} ${f.level} (expected ${c.levels.join("-")}) basics: ${f.basic_grammar.pattern}${s.ruleOk ? "" : " WRONG RULE"} ${model}`);
        for (const e of f.grammatical_errors) console.log(`       ${s.falsePositives.includes(e.said) ? "FALSE POSITIVE" : "error"}: "${e.said}" -> "${e.better}"`);
        for (const m of s.missed) console.log(`       missed: "${m}"`);
        for (const i of f.optional_level_up) console.log(`       idea: "${i.said}" / "${i.also}"`);
      } catch (error) {
        scores.push({ failed: error.message });
        console.log(`FAIL ${c.id.padEnd(20)} ${error.message}`);
      }
    }
  }
  const v = verdict(scores);
  console.log(`\nFalse positives on correct answers: ${v.falsePositives} (must be 0)`);
  console.log(`Real errors found: ${v.found}/${v.expected} (at least 80%)`);
  console.log(`Basic-grammar rule applied wrongly: ${v.rules} (must be 0)`);
  console.log(`Level in range: ${v.levels}/${v.answered} (at least 90%)`);
  console.log(`Answered: ${v.answered}/${v.total} (must be all)`);
  console.log(`Models: ${[...models].map(([m, n]) => `${m} x${n}`).join(", ") || "none"}`);
  console.log(v.pass ? "RESULT: PASS" : "RESULT: FAIL");
  return v.pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
