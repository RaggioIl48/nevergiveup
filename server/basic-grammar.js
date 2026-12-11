// Control of basic A1/A2 grammar in a transcript, and what it allows the level to be.
// Two sources: the uses the AI model lists, accepted only when the words were said and the correction changes that
// structure, and a conservative reading of the text itself, so a model that overlooks the errors cannot hide them.
// Counting correct uses too is what separates a slip from an error the learner always makes.

export const normalize = (s) => (String(s ?? "").toLowerCase().replace(/[‘’]/g, "'").match(/[a-z0-9']+/g) || []).join(" ");
const words = (s) => normalize(s).split(" ").filter(Boolean);
const set = (s) => new Set(s.trim().split(/\s+/));

// Each structure: what the learner reads next to the evidence.
export const STRUCTURES = {
  third_person_s: { name: "Third person -s", rule: "In the present simple, we add -s to most verbs when the subject is he, she or it. Have becomes has, and don’t becomes doesn’t.", es: "En presente simple, el verbo lleva -s con he, she o it.", practice: "Say five sentences about what one friend does every day. Start each one with he or she." },
  plural: { name: "Plurals", rule: "After many, several, a few or a number above one, the noun is plural. Some plurals are irregular: person, people; child, children.", es: "Después de many, several o un número mayor que uno, el sustantivo va en plural.", practice: "Describe your street with numbers and many: two shops, many people, several trees." },
  future: { name: "Talking about the future", rule: "For a future action, use will or be going to before the verb: I will go, I’m going to study.", es: "Para el futuro se usa will o be going to antes del verbo.", practice: "Say four plans for tomorrow. Use I will or I’m going to in each one." },
  be_agreement: { name: "Am, is, are", rule: "The verb be changes with the subject: I am, he is, they are. People is a plural: people are.", es: "El verbo be cambia con el sujeto. People es plural: people are.", practice: "Describe three people you know and how they are today." },
  do_support: { name: "Do and does", rule: "Negatives and questions in the present use do or does before the verb, and did in the past.", es: "Las negaciones y preguntas usan do, does o did.", practice: "Say three things you don’t do and ask three questions with do you." },
  past_simple: { name: "Past simple", rule: "For a finished moment in the past, use the past form of the verb: I went, we ate, she worked.", es: "Para algo terminado en el pasado, el verbo va en pasado.", practice: "Tell what you did yesterday in five sentences, in order." },
  missing_subject: { name: "Missing subject", rule: "An English sentence needs a subject, even when Spanish leaves it out: because it is quiet.", es: "En inglés el sujeto no se omite.", practice: "Describe your home with it is and there is in every sentence." },
};

// Verbs whose base form is never also a past form, so "she put" or "he cut" can never be reported.
const VERBS = "work live like want need go think say know get make take give use find tell ask seem feel try call look love hate study play eat drink sleep speak talk walk run travel visit buy sell pay spend cook clean wash help teach learn write listen watch wear drive start finish open close believe understand remember forget prefer enjoy hope wait arrive leave stay come see hear bring keep send show change grow win lose move follow worry share smile laugh cry sing dance swim".split(" ");
const IRREGULAR_S = { go: "goes", watch: "watches", teach: "teaches", wash: "washes", finish: "finishes", study: "studies", try: "tries", cry: "cries", worry: "worries" };
const sForm = (v) => IRREGULAR_S[v] || `${v}s`;
const VERB_S = new Map(VERBS.map((v) => [v, sForm(v)]));
const S_FORMS = new Set(VERB_S.values());

const PEOPLE = set("mother father mom mum dad sister brother friend wife husband son daughter boss teacher cousin uncle aunt grandmother grandfather grandma grandpa girlfriend boyfriend neighbour neighbor roommate partner");
const OWNER = set("my his her our your their");
const ADVERBS = set("always usually often never sometimes also really only still just");
// Before a subject, these mean the next verb is rightly in its base form, or that the person is not the subject.
const NO_S_BEFORE = set("do does did don't doesn't didn't can can't cannot could couldn't will won't would wouldn't shall should shouldn't may might must mustn't let lets make makes made help helps helped see saw seen watch watched hear heard have had or nor");
const PREPOSITIONS = set("with of for to from by about like than at on in without near behind beside or");
const SUBJUNCTIVE = set("suggest suggested suggests recommend recommended recommends insist insisted insists demand demanded demands important essential necessary vital");

const NOUNS = { person: "people", child: "children", man: "men", woman: "women", country: "countries", city: "cities", family: "families", party: "parties", class: "classes", bus: "buses", church: "churches", company: "companies", activity: "activities", university: "universities" };
for (const n of "friend brother sister student teacher book car house job thing problem idea reason place day week month year hour minute time cousin son daughter dog cat movie film song game phone computer language word question way shop restaurant park street tree room bed table chair colleague neighbour neighbor tourist worker parent kid boy girl hobby".split(" ")) NOUNS[n] ??= n.endsWith("by") ? `${n.slice(0, -1)}ies` : `${n}s`;
const PLURALS = new Set(Object.values(NOUNS));
const QUANTIFIERS = set("many several few two three four five six seven eight nine ten twenty thirty");
// After a number, what may follow the noun for it to be the head: "two brother and" is an error, "two day trip" is not.
const AFTER_NOUN = set("and or but because so that who which is are was were have has had do don't can will in on at of to for from with here there when where every i you he she we they it think like live work want need go come say my very also ago a an the per each once");

const SUBJECTS = set("i you he she it we they");

const FUTURE_TIME = [["tomorrow"], ["next", "week"], ["next", "month"], ["next", "year"], ["next", "weekend"], ["next", "summer"]];
// The present is right for timetables and arrangements ("tomorrow I leave at eight", "next week I have an exam"),
// so the verbs that often name one are left out.
const FUTURE_VERBS = set("go visit buy study eat cook help call write take make do talk speak send pay clean wash learn read watch sleep rest");
const TIME_CLAUSE = set("when if before after until unless while once as");
const BE = set("am is are was were i'm he's she's it's you're we're they're isn't aren't wasn't weren't there's that's");
const PAST = set("went ate saw had did was were bought came took made got gave found told thought said felt left met knew began drank drove flew forgot grew heard kept lost paid ran sat sent sang slept spoke spent swam taught wore won wrote brought broke chose fell held stood understood woke");
const SURE_PAST = new Set([...PAST].filter((w) => !["had", "did", "was", "were", "left", "found"].includes(w)));

const isVerb = (w) => VERB_S.has(w) || S_FORMS.has(w) || PAST.has(w) || BE.has(w) || ["have", "has"].includes(w) || /[a-z]{2}ed$/.test(w);
// "My cousin Ana and my brother live here": two people share the verb when nothing between the first one and "and" is a verb.
function sharesVerb(tokens, and) {
  let verb = false;
  for (let i = and - 1; i >= Math.max(0, and - 8); i -= 1) {
    // A pronoun that is not right before "and" already has its own verb, even one that is not in the lists.
    if (SUBJECTS.has(tokens[i])) return i === and - 1;
    if (PEOPLE.has(tokens[i]) || tokens[i] === "me") return !verb;
    if (isVerb(tokens[i])) verb = true;
  }
  return !verb;
}

const range = (structure, start, end, better) => ({ structure, start, end, better });

// What the words show by themselves. Anything doubtful is left out: silence is better than a false correction.
export function readTranscript(tokens) {
  const wrong = [];
  const right = [];
  const t = (i) => tokens[i] ?? "";
  const back = (i, n) => tokens.slice(Math.max(0, i - n), i);

  for (let i = 0; i < tokens.length; i += 1) {
    // Third person: he / she / it, or "my brother".
    const noun = OWNER.has(t(i)) && PEOPLE.has(t(i + 1));
    if (t(i) === "he" || t(i) === "she" || t(i) === "it" || noun) {
      const end = noun ? i + 1 : i;
      let v = end + 1;
      if (ADVERBS.has(t(v))) v += 1;
      const verb = t(v);
      if (S_FORMS.has(verb) || verb === "has" || verb === "doesn't") right.push(range("third_person_s", i, v));
      else {
        const before = back(i, 1)[0] ?? "";
        // "He and she work": two people, so no -s. After a whole clause, "and she work" is an error.
        const pair = before === "and" && (i < 3 || (noun && sharesVerb(tokens, i - 1)) || SUBJECTS.has(t(i - 2)) || PEOPLE.has(t(i - 2)) || OWNER.has(t(i - 3)) || (noun && ["the", "a"].includes(t(i - 3))));
        const free = !pair && !NO_S_BEFORE.has(before) && !(noun && PREPOSITIONS.has(before)) && !back(i, 4).some((w) => SUBJUNCTIVE.has(w));
        // "it" is also an object ("make it work", "I love it have you seen"), so only its negative form is certain.
        const negative = verb === "don't" || verb === "dont";
        const positive = t(i) !== "it" && (VERB_S.has(verb) || verb === "have");
        if (free && (negative || positive)) {
          const fixed = negative ? "doesn't" : verb === "have" ? "has" : sForm(verb);
          wrong.push(range("third_person_s", i, v, [...tokens.slice(i, v), fixed].join(" ")));
        }
      }
    }
    // Plurals after a quantity.
    if (QUANTIFIERS.has(t(i))) {
      const next = t(i + 1);
      if (PLURALS.has(next)) right.push(range("plural", i, i + 1));
      else if (Object.hasOwn(NOUNS, next) && (i + 2 >= tokens.length || AFTER_NOUN.has(t(i + 2)) || (["many", "several"].includes(t(i)) && !t(i + 2).endsWith("s") && !PLURALS.has(t(i + 2))))) wrong.push(range("plural", i, i + 1, `${t(i)} ${NOUNS[next]}`));
    }
    // Future time followed by a bare verb.
    for (const time of FUTURE_TIME) {
      if (!time.every((w, k) => t(i + k) === w)) continue;
      const s = i + time.length;
      if (!["i", "we", "they", "you"].includes(t(s)) || !FUTURE_VERBS.has(t(s + 1)) || back(i, 5).some((w) => TIME_CLAUSE.has(w))) continue;
      if (t(s + 1) === "have" && t(s + 2) === "to") continue; // "tomorrow I have to work" is correct
      wrong.push(range("future", i, s + 1, `${time.join(" ")} ${t(s) === "i" ? "I" : t(s)} will ${t(s + 1)}`));
    }
    if (t(i) === "will" || t(i) === "won't" || /^(i|you|he|she|it|we|they)'ll$/.test(t(i)) || t(i) === "gonna" || (t(i) === "going" && t(i + 1) === "to")) right.push(range("future", i, i));
    // "Helping people is important": the subject is the activity.
    if (t(i) === "people" && t(i + 1) === "is" && !back(i, 4).some((w) => w.endsWith("ing") && !["morning", "evening", "during"].includes(w)) && !PREPOSITIONS.has(t(i - 1)) && !["the", "these", "those"].includes(t(i - 1))) wrong.push(range("be_agreement", i, i + 1, "people are"));
    if ((t(i) === "i" && t(i + 1) === "am") || (["he", "she", "it"].includes(t(i)) && t(i + 1) === "is") || (["we", "you", "they", "people"].includes(t(i)) && t(i + 1) === "are")) right.push(range("be_agreement", i, i + 1));
    else if (/^(i'm|he's|she's|it's|we're|you're|they're)$/.test(t(i))) right.push(range("be_agreement", i, i));
    if (SURE_PAST.has(t(i))) right.push(range("past_simple", i, i));
    if (["don't", "doesn't", "didn't"].includes(t(i))) right.push(range("do_support", i, i));
    if ((t(i) === "it" && t(i + 1) === "is") || t(i) === "it's" || t(i) === "there's" || (t(i) === "there" && ["is", "are"].includes(t(i + 1)))) right.push(range("missing_subject", i, i));
  }
  return { wrong, right };
}

const minus = (a, b) => { const rest = [...b]; return a.filter((w) => { const i = rest.indexOf(w); if (i < 0) return true; rest.splice(i, 1); return false; }); };
const pluralOf = (w) => NOUNS[w] || (/[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(w) ? `${w}es` : `${w}s`);
const thirdOf = (w) => ({ have: "has", do: "does", "don't": "doesn't", dont: "doesn't", be: "is" }[w] || VERB_S.get(w) || (/[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : /(s|x|ch|sh|o)$/.test(w) ? `${w}es` : `${w}s`));

// The correction must change the structure it names; otherwise the model is calling something else a basic error.
const CHANGES = {
  third_person_s: (gone, added) => gone.some((w) => added.includes(thirdOf(w))),
  plural: (gone, added) => gone.some((w) => added.includes(pluralOf(w))) || (gone.some((w) => /^(childs|childrens|mans|womans|peoples|persons)$/.test(w)) && added.some((w) => PLURALS.has(w))),
  future: (gone, added, said) => added.some((w) => ["will", "won't", "going"].includes(w) || w.endsWith("'ll")) && !said.some((w) => ["will", "won't", "going", "gonna", "can", "must", "should", "might", "may", "would"].includes(w) || w.endsWith("'ll"))
    && !said.some((w, i) => BE.has(w) && said[i + 1]?.endsWith("ing"))
    && !said.some((w, i) => w === "have" && SUBJECTS.has(said[i - 1])), // "tomorrow I have an exam" is correct
  be_agreement: (gone, added) => added.some((w) => BE.has(w)),
  do_support: (gone, added) => added.some((w) => /^(do|does|did|don't|doesn't|didn't)$/.test(w)),
  past_simple: (gone, added) => gone.some((w) => !PAST.has(w)) && added.some((w) => PAST.has(w) || w.endsWith("ed")),
  missing_subject: (gone, added) => added.some((w) => /^(it|there|he|she|i|we|they|you|it's|there's|he's|she's|they're)$/.test(w)),
};

const touches = (a, b) => a.start <= b.end && b.start <= a.end;
const inside = (a, b) => a.start >= b.start && a.end <= b.end;

function locate(tokens, part, taken) {
  for (let i = 0; i + part.length <= tokens.length; i += 1) {
    const at = { start: i, end: i + part.length - 1 };
    if (part.every((w, k) => tokens[i + k] === w) && !taken.some((x) => touches(x, at))) return at;
  }
  return null;
}

// "She work, she works in a bank": the learner fixed it, so it is not an error.
const selfCorrected = (tokens, e) => ` ${tokens.slice(e.end + 1, e.end + 7).join(" ")} `.includes(` ${words(e.better).slice(-2).join(" ")} `);

const ORDER = ["none", "occasional", "repeated", "systematic", "persistent"];
const worst = (a, b) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

function patternOf(wrong, right) {
  if (!wrong) return "none";
  const rate = wrong / (wrong + right);
  if (wrong >= 3 && rate >= 0.5) return "systematic";
  return wrong === 1 || (wrong === 2 && rate < 0.5) ? "occasional" : "repeated";
}

// uses: [{ structure, said, better, verdict: "wrong" | "correct" }] from the model.
// doubtful(said, better): the recognizer may have misheard those words.
export function basicGrammar(transcript, uses = [], doubtful = () => false) {
  const tokens = words(transcript);
  const seen = readTranscript(tokens);
  const keep = (e) => !doubtful(tokens.slice(e.start, e.end + 1).join(" "), normalize(e.better)) && !selfCorrected(tokens, e);
  const found = [...seen.wrong];
  const right = [...seen.right];
  for (const u of Array.isArray(uses) ? uses.slice(0, 60) : []) {
    if (!Object.hasOwn(STRUCTURES, String(u?.structure))) continue;
    const said = words(u.said);
    const same = (x) => x.structure === u.structure;
    if (!said.length || said.length > 14) continue;
    if (u.verdict === "correct") {
      const at = locate(tokens, said, [...found, ...right].filter(same));
      if (at) right.push({ structure: u.structure, ...at });
      continue;
    }
    const better = words(u.better);
    if (u.verdict !== "wrong" || !CHANGES[u.structure](minus(said, better), minus(better, said), said)) continue;
    const at = locate(tokens, said, found.filter(same));
    // A form the text itself shows to be right stays right, unless the correction leaves it alone.
    if (!at || seen.right.some((r) => same(r) && inside(r, at) && !` ${better.join(" ")} `.includes(` ${tokens.slice(r.start, r.end + 1).join(" ")} `))) continue;
    found.push({ structure: u.structure, ...at, better: String(u.better) });
  }
  const errors = found.filter(keep).sort((a, b) => a.start - b.start);
  const correct = right.filter((r) => !found.some((e) => e.structure === r.structure && touches(e, r)));

  const structures = Object.keys(STRUCTURES).flatMap((id) => {
    const list = errors.filter((e) => e.structure === id);
    if (!list.length) return [];
    const ok = correct.filter((r) => r.structure === id).length;
    return [{
      structure: id, ...STRUCTURES[id], pattern: patternOf(list.length, ok), wrong: list.length, right: ok,
      errors: list.slice(0, 4).map((e) => ({ said: tokens.slice(e.start, e.end + 1).join(" ").replace(/\bi\b/g, "I"), better: e.better.slice(0, 200) })),
    }];
  }).sort((a, b) => b.wrong - a.wrong);

  let pattern = structures.reduce((p, s) => worst(p, s.pattern), "none");
  // Different elementary errors that add up: no single structure is always wrong, but the basics are not in place.
  const wrong = structures.reduce((n, s) => n + s.wrong, 0);
  const uses_ = wrong + structures.reduce((n, s) => n + s.right, 0);
  const dense = wrong >= 4 ? tokens.length <= wrong * 40 : wrong === 3 && tokens.length <= 36;
  if (structures.length >= 2 && dense && wrong / uses_ >= 0.5) pattern = "persistent";
  return { pattern, capped: pattern === "systematic" || pattern === "persistent", structures };
}
