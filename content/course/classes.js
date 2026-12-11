// Classes written by hand: grammar and discourse. Each one explains, lets the learner notice the pattern, and only
// then asks. Items carry the concept they give evidence about and the context they happen in.
// learn panels: [title, explanation, Spanish support, [[example, translation]...], watch-out?]
import { variants, stableShuffle } from "./activities.js";

const K = (id, name, es, level) => ({ id: `g.${id}`, type: "grammar", term: name, es, level });

const ch = (c, ctx, q, options, a, why, hint) => ({ c, ctx, rung: "understand", skill: "grammar", kind: "choice", q, options, a, why, hints: hint ? [hint] : undefined });
const ty = (c, ctx, q, a, why, hint) => ({ c, ctx, rung: "recall", skill: "grammar", kind: "type", q, a: variants(a), why, hints: hint ? [hint] : undefined });
const fx = (c, ctx, q, wrong, why) => ({ c, ctx, rung: "understand", skill: "grammar", kind: "fix", q, a: q.split(/\s+/).indexOf(wrong), why });
const or = (c, ctx, sentence, why, also = []) => ({ c, ctx, rung: "recall", skill: "grammar", kind: "order", q: stableShuffle(sentence.split(/\s+/), sentence).join(" / "), a: [sentence, ...also], why, hints: [`It starts with “${sentence.split(" ")[0]}”.`] });
const tr = (c, ctx, q, a, why, hint) => ({ c, ctx, rung: "apply", skill: "writing", kind: "transform", q, a: variants(a), why, hints: hint ? [hint] : undefined });
const di = (c, ctx, say, why) => ({ c, ctx, rung: "recall", skill: "listening", kind: "dictation", say, a: [say], why });
const dg = (c, ctx, lines, q, options, a, why) => ({ c, ctx, rung: "understand", skill: "listening", kind: "dialogue", script: lines.map(([who, text]) => ({ who, text })), q, options, a, why });
const rd = (c, ctx, text, q, options, a, why) => ({ c, ctx, rung: "understand", skill: "reading", kind: "read", text, q, options, a, why });
const sh = (c, ctx, say) => ({ c, ctx, rung: "recognise", skill: "speaking", kind: "shadow", say, why: "Say the whole sentence clearly." });
const pr = (c, q, target, model) => ({ c, ctx: "personal", rung: "produce", skill: "production", kind: "produce", q, target, model, why: "" });

const BE = K("be", "am / is / are", "ser y estar", "A1");
const BE_NEG = K("be-questions", "questions and negatives with be", "preguntas y negaciones con be", "A1");
const ARTICLE = K("a-an", "a / an with jobs and things", "un, una", "A1");
const POSS = K("possessives", "my, your, his, her", "mi, tu, su", "A1");
const THIS = K("this-that", "this, that, these, those", "este, ese, estos, esos", "A1");
const PRES = K("present-simple-i-you", "present simple: I, you, we, they", "presente simple", "A1");
const HEDGE = K("distancing", "distancing: would, might, tend to, seem", "suavizar una afirmación", "C1");
const CLEFT = K("cleft", "cleft sentences: What I need is… / It was… that", "énfasis con oraciones hendidas", "C1");
const LITOTES = K("understatement", "understatement: not exactly, a bit, not bad", "atenuación", "C2");
const IRONY = K("irony", "signals of irony", "señales de ironía", "C2");

export const grammarConcepts = [BE, BE_NEG, ARTICLE, POSS, THIS, PRES, HEDGE, CLEFT, LITOTES, IRONY];

const b = BE.id, q = BE_NEG.id, an = ARTICLE.id, po = POSS.id, th = THIS.id, ps = PRES.id, hd = HEDGE.id, cl = CLEFT.id, li = LITOTES.id, ir = IRONY.id;

export const classes = {
  "a1-first-1": {
    title: "Say who you are", goal: "I can say my name, where I am from and how I feel.",
    learn: [
      ["One verb, two ideas", "English uses one verb, “be”, for identity and for how or where you are.", "“Ser” y “estar” son el mismo verbo en inglés: be.", [["I am Ana.", "Soy Ana."], ["I am tired.", "Estoy cansada."], ["I am in Lima.", "Estoy en Lima."]]],
      ["Three forms", "I am. You, we, they are. He, she, it is. In conversation we use the short forms: I'm, you're, she's.", "Al hablar se usan casi siempre las formas cortas.", [["I'm from Peru.", "Soy de Perú."], ["They're students.", "Son estudiantes."], ["She's happy.", "Está contenta."]], "English always needs the subject. “Is happy” is not a sentence: say “She is happy”."],
    ],
    notice: ch(b, "people", "I am Leo. · She is Eva. · We are friends. What changes the form of the verb?", ["The person (I, she, we…)", "The time of day", "If it is identity or a feeling"], 0, "The subject decides: I am, she is, we are."),
    guided: [
      ch(b, "people", "My name ___ Carlos.", ["am", "is", "are"], 1, "“My name” is like “it”: is.", "My name = it."),
      ch(b, "travel", "We ___ from Colombia.", ["is", "am", "are"], 2, "We, you and they take “are”.", "We = you = they."),
      ty(b, "health", "I ___ very tired today.", "[am|'m|I'm|I am]", "With “I”, the form is always “am”.", "Only one form goes with “I”."),
      fx(b, "people", "My parents is at home.", "is", "My parents = they: my parents are at home."),
    ],
    context: [
      dg(b, "travel", [["A", "Hi! I'm Marco. I'm from Italy."], ["B", "Nice to meet you. I'm Julia, and this is my brother, Pedro. We're from Brazil."]], "Where is Pedro from?", ["Italy", "Brazil", "We don't know"], 1, "Julia says “We're from Brazil”: she and her brother."),
      rd(b, "study", "Hello! I'm Sara. I'm 22 and I'm a student in Madrid, but I'm from Chile. My classes are in the morning. I'm tired, but I'm happy!", "How is Sara?", ["Tired and sad", "Tired but happy", "Ill"], 1, "She says: “I'm tired, but I'm happy.”"),
      sh(b, "people", "Hi, I'm Ana, and I'm from Mexico."),
    ],
    recall: [
      or(b, "people", "She is my best friend.", "Subject + is + the rest."),
      ty(b, "home", "Your keys ___ on the table.", "are", "Your keys = they: are."),
      tr(b, "translation", "Say it in English: “Estamos en casa.”", "[We are|We're] [at home|home]", "Don't forget the subject: we."),
      tr(b, "translation", "Say it in English: “Ella es de Perú.”", "[She is|She's] from Peru", "Don't forget the subject: she."),
      di(b, "work", "They are in the office today.", "They are."),
    ],
    produce: pr(b, "Introduce yourself to a new classmate: your name, where you are from and how you are today.", "am / is / are", "Hi! I'm Ana. I'm from Mexico, and I'm a bit nervous today."),
  },
  "a1-first-2": {
    title: "Ask and say no", goal: "I can ask simple questions about a person and answer them.",
    learn: [
      ["Change the order to ask", "For a question, put the verb before the person. You are tired becomes Are you tired?", "Para preguntar, el verbo va antes de la persona. No alcanza con cambiar la entonación.", [["Are you from here?", "¿Eres de aquí?"], ["Is he your brother?", "¿Es tu hermano?"], ["Where are you from?", "¿De dónde eres?"]]],
      ["Add “not” to say no", "Put “not” after the verb: I'm not, he isn't, they aren't.", "La negación va después del verbo.", [["I'm not hungry.", "No tengo hambre."], ["It isn't expensive.", "No es caro."]], "Never say “I no am”. And use “be”, not “have”, for hunger, cold and age: I'm hungry, I'm cold, I'm 20."],
      ["Short answers", "Don't answer only “Yes” or “No”. Add the person and the verb.", "Las respuestas cortas suenan amables. “Yes” solo puede sonar seco.", [["Are you OK? Yes, I am.", "¿Estás bien? Sí."], ["Is it late? No, it isn't.", "¿Es tarde? No."]]],
    ],
    notice: ch(q, "people", "You are ready. → Are you ready? What happened?", ["A new word was added", "The verb moved to the front", "Only the voice changed"], 1, "In questions with “be”, the verb goes first."),
    guided: [
      ch(q, "travel", "___ from Argentina?", ["You are", "Are you", "Do you"], 1, "Question: verb + person.", "The verb goes first."),
      ch(q, "people", "He ___ my boss. He's my friend.", ["no is", "isn't", "not is"], 1, "Is + not = isn't.", "“Not” goes after the verb."),
      ty(q, "home", "“Are you cold?” “Yes, I ___.”", "am", "In short answers with “yes” we use the long form: Yes, I am.", "Same verb as the question, for “I”."),
      fx(q, "daily", "I have hungry. Let's eat!", "have", "Hunger uses “be”: I am hungry."),
    ],
    context: [
      dg(q, "travel", [["A", "Excuse me, is this seat free?"], ["B", "No, sorry, it isn't. My husband is in the bathroom."]], "Can A sit there?", ["Yes", "No", "Only for five minutes"], 1, "B says “it isn't”: the seat is taken."),
      ch(q, "work", "Someone asks: “Are you the new teacher?” You are a student. What do you say?", ["No, I'm not. I'm a student.", "No, I no am. I'm student.", "Not, I'm a student."], 0, "No, I'm not + a full sentence is polite and clear."),
      sh(q, "people", "Where are you from?"),
    ],
    recall: [
      or(q, "friends", "Where are your friends today?", "Question word + verb + person."),
      tr(q, "grammar", "Make it a question: “She is at home.”", "Is she [at|] home", "The verb goes first."),
      tr(q, "grammar", "Make it negative: “We are late.”", "[We are not|We aren't|We're not] late", "“Not” goes after the verb."),
      tr(b, "translation", "Say it in English: “Tengo 25 años.”", "[I am|I'm] [25|twenty-five|twenty five] [years old|]", "Age uses “be” in English."),
      di(q, "travel", "Is the museum open on Monday?", "Question with “is”."),
    ],
    produce: pr(q, "You meet someone on a train. Write three questions to know the person better. Use “be”.", "questions with are / is", "Are you from here? Is this your first time in the city? Where are your friends?"),
  },
  "a1-first-3": {
    title: "Jobs and things", goal: "I can say what I do and name things around me.",
    learn: [
      ["A job needs “a” or “an”", "In English you are a teacher, an engineer, a student. The little word is not optional.", "En español decimos “soy profesor”. En inglés hace falta a o an.", [["I'm a nurse.", "Soy enfermera."], ["He's an engineer.", "Es ingeniero."]]],
      ["A or an? Listen to the sound", "Use “an” before a vowel sound: an apple, an hour. Use “a” before a consonant sound: a car, a university.", "Importa el sonido, no la letra: an hour (la h no suena), a university (empieza con sonido “iu”).", [["an office", "una oficina"], ["an hour", "una hora"], ["a university", "una universidad"]], "No “a” with plurals: They are doctors."],
    ],
    notice: ch(an, "study", "an apple · an hour · a house · a university. Why “an hour” but “a house”?", ["Because “hour” starts with a vowel sound", "Because “hour” is a longer word", "Because houses are bigger"], 0, "The “h” in hour is silent, so the word starts with a vowel sound."),
    guided: [
      ch(an, "work", "My sister is ___ doctor.", ["a", "an", "(nothing)"], 0, "Doctor starts with a consonant sound.", "Say it aloud: d…"),
      ch(an, "work", "He's ___ architect.", ["a", "an", "(nothing)"], 1, "Architect starts with a vowel sound.", "Say it aloud: a…"),
      ty(an, "daily", "The film is ___ hour long. (a or an)", "an", "The “h” is silent, so use “an”.", "The “h” has no sound."),
      fx(an, "work", "They are a teachers.", "a", "No “a” before a plural: They are teachers."),
    ],
    context: [
      dg(an, "friends", [["A", "What does your wife do?"], ["B", "She's an actor. And you? Are you a musician?"], ["A", "No, I'm a dentist!"]], "What is A's job?", ["Actor", "Musician", "Dentist"], 2, "A says “I'm a dentist”."),
      rd(an, "work", "This is our team. Nora is an accountant and Ben is a driver. Lucas and Mia are cooks. I'm a student, and I work here at the weekend.", "Who are cooks?", ["Nora and Ben", "Lucas and Mia", "The whole team"], 1, "“Lucas and Mia are cooks.”"),
      sh(an, "work", "She's an engineer, and he's a nurse."),
    ],
    recall: [
      or(an, "work", "My father is an English teacher.", "“An” goes with the next word: an English teacher."),
      tr(an, "translation", "Say it in English: “Soy estudiante.”", "[I am|I'm] a student", "Jobs and roles need “a” or “an”."),
      tr(an, "translation", "Say it in English: “Ella es ingeniera.”", "[She is|She's] an engineer", "Vowel sound: an engineer."),
      tr(q, "grammar", "Make it negative: “He is a doctor.”", "[He is not|He isn't|He's not] a doctor", "“Not” goes after “is”."),
      di(an, "travel", "It's an old hotel near a university.", "An old, but a university."),
    ],
    produce: pr(an, "Write about three people in your family: who they are and what they do.", "a / an with jobs", "My mother is a nurse. My brother is an artist. My cousins are students."),
  },
  "a1-first-4": {
    title: "My family and yours", goal: "I can introduce my family and talk about what belongs to each person.",
    learn: [
      ["Look at the owner", "My, your, his, her, our, their. The word changes with the owner, not with the thing.", "“Su” tiene cuatro traducciones: his (de él), her (de ella), their (de ellos) y your (de usted).", [["This is Tom and his sister.", "Tom y su hermana (de él)."], ["This is Ana and her brother.", "Ana y su hermano (de ella)."], ["They love their dog.", "Quieren a su perro (de ellos)."]], "His sister, her brother. Think of the owner, not of the second person."],
      ["No plural form", "These words never change: my book, my books.", "“Mis” también es my.", [["my friend, my friends", "mi amigo, mis amigos"]]],
    ],
    notice: ch(po, "family", "Ana and her brother · Tom and his sister. Why “her brother”?", ["Because brother is masculine", "Because the owner, Ana, is a woman", "Because there is only one brother"], 1, "His and her follow the owner."),
    guided: [
      ch(po, "family", "Luis is here with ___ wife.", ["her", "his", "their"], 1, "The owner is Luis, a man: his.", "Who is the owner? Luis."),
      ch(po, "family", "My grandparents and ___ cat.", ["his", "her", "their"], 2, "Two owners: their.", "There are two owners."),
      ty(po, "friends", "Marta is a singer. I love ___ voice.", "her", "The owner is Marta: her voice.", "The voice of a woman."),
      fx(po, "family", "Mys brothers are tall.", "Mys", "“My” never changes: my brothers."),
    ],
    context: [
      dg(po, "family", [["A", "Is that your sister in the photo?"], ["B", "No, that's my brother's girlfriend. The baby is their son."]], "Who is the baby?", ["B's son", "B's brother's son", "B's sister's son"], 1, "“Their son”: the son of the brother and his girlfriend."),
      rd(po, "family", "This is my friend Daniel. His mother is a teacher and his father is a chef. Their restaurant is famous in our town.", "Whose restaurant is it?", ["Daniel's parents'", "The writer's", "The teacher's school"], 0, "“Their” refers to his mother and father."),
      sh(po, "family", "This is my brother, and that's his wife."),
    ],
    recall: [
      or(po, "home", "Their house is next to our school.", "Their + thing; our + thing."),
      tr(po, "translation", "Say it in English: “Ana y su hermano.”", "Ana and her brother", "The owner is Ana."),
      tr(po, "translation", "Say it in English: “Mis padres están en casa.”", "My parents are [at home|home]", "“My” has no plural."),
      ty(an, "work", "His father is ___ actor.", "an", "Vowel sound: an actor."),
      di(po, "friends", "What's your name, and what's her name?", "Your, her."),
    ],
    produce: pr(po, "Describe a family you know: names, jobs and what they have. Use his, her and their.", "my, his, her, their", "My friend Leo has a big family. His wife is a doctor, and their children are very funny."),
  },
  "a1-first-5": {
    title: "This, that and those", goal: "I can point at things, ask what they are and shop with simple words.",
    learn: [
      ["Near or far, one or many", "This (one, near), these (many, near). That (one, far), those (many, far).", "Este / estos (cerca) y ese, aquel / esos, aquellos (lejos).", [["This is my phone.", "Este es mi teléfono."], ["These are my keys.", "Estas son mis llaves."], ["That is my car over there.", "Aquel es mi auto."], ["Those shoes are nice.", "Esos zapatos son lindos."]], "This and these sound different: /ðɪs/ is short, /ðiːz/ is long."],
      ["Introduce people with “this is”", "When you introduce someone, say “This is…”, never “He is…” and never “These is…”.", "Para presentar a alguien: This is my friend Leo.", [["Mum, this is Leo.", "Mamá, este es Leo."]]],
    ],
    notice: ch(th, "shopping", "this book · these books · that book · those books. When do we use “these”?", ["One thing, near", "Many things, near", "Many things, far"], 1, "These = near and plural."),
    guided: [
      ch(th, "shopping", "Excuse me, how much are ___ oranges here?", ["this", "these", "that"], 1, "Oranges are plural, and they are near.", "Many, and near."),
      ch(th, "travel", "Look at ___ bird on the roof!", ["that", "this", "those"], 0, "One bird, far away.", "One, and far."),
      ty(th, "friends", "Dad, ___ is my friend Rosa.", "this", "Use “this is” to introduce someone.", "How do you introduce a person?"),
      fx(th, "shopping", "This jeans are too big.", "This", "Jeans are plural: these jeans."),
    ],
    context: [
      dg(th, "shopping", [["A", "Can I help you?"], ["B", "Yes, please. How much are those boots in the window?"], ["A", "The black ones? They're ninety euros."]], "Where are the boots?", ["In B's hands", "In the window, not near B", "On B's feet"], 1, "B says “those boots in the window”."),
      ch(th, "home", "You have a photo in your hand. What do you say?", ["This is my grandmother.", "That is my grandmother over there.", "These is my grandmother."], 0, "It is near and it is one person."),
      sh(th, "shopping", "How much are these shoes?"),
    ],
    recall: [
      or(th, "home", "Those are not my glasses.", "Those + are + not."),
      tr(th, "grammar", "Make it plural: “This is my book.”", "These are my books", "This is → these are."),
      tr(th, "translation", "Say it in English: “¿Qué es eso?”", "[What is|What's] that", "One thing, far: that."),
      tr(po, "translation", "Say it in English: “Esta es su esposa.” (of Tom)", "This is his wife", "The owner is Tom: his."),
      di(th, "shopping", "These apples are good, but those are cheaper.", "These (near), those (far)."),
    ],
    produce: pr(th, "Look around you. Describe things that are near and things that are far. Use this, that, these and those.", "this, that, these, those", "This is my desk, and these are my books. That is my neighbour's car."),
  },
  "a1-first-6": {
    title: "What I do every day", goal: "I can talk about my habits and say what I don't do.",
    learn: [
      ["The simple form for habits", "For things you do regularly, use the verb with no change: I work, you live, we eat, they study.", "Con I, you, we y they el verbo no cambia.", [["I work in a shop.", "Trabajo en una tienda."], ["We eat at nine.", "Comemos a las nueve."]]],
      ["Don't and do", "To say no, use “don't” before the verb. To ask, start with “Do”.", "El inglés necesita un auxiliar: don't para negar, do para preguntar.", [["I don't like coffee.", "No me gusta el café."], ["Do you live here?", "¿Vives aquí?"]], "Don't mix “be” with other verbs: say “I work”, not “I am work”."],
    ],
    notice: ch(ps, "daily", "I am tired. → I'm not tired. · I work. → I don't work. When do we use “don't”?", ["Always, to say no", "With action verbs, but not with “be”", "Only in questions"], 1, "“Be” makes its own negative. Other verbs need “don't”."),
    guided: [
      ch(ps, "daily", "I ___ breakfast at seven.", ["am have", "have", "has"], 1, "With “I”, the verb has no change, and no “am”.", "One verb is enough."),
      ch(ps, "friends", "They ___ speak English at home.", ["aren't", "no", "don't"], 2, "Speak is an action verb: don't speak.", "Speak is not “be”."),
      ty(ps, "travel", "___ you live near here?", "Do", "Questions with action verbs start with “Do”.", "A two-letter word."),
      fx(ps, "work", "I am work in a bank.", "am", "One verb only: I work in a bank."),
    ],
    context: [
      dg(ps, "friends", [["A", "Do you like football?"], ["B", "I don't play, but I watch it with my friends every Sunday."]], "What does B do on Sundays?", ["Plays football", "Watches football", "Works"], 1, "B doesn't play but watches it."),
      rd(ps, "daily", "I get up at six because I live far from my job. I don't drive: I take two buses. In the evening I cook, read and go to bed early.", "How does the writer go to work?", ["By car", "By bus", "On foot"], 1, "“I don't drive: I take two buses.”"),
      sh(ps, "daily", "I don't work on Sundays."),
    ],
    recall: [
      or(ps, "home", "We don't have a garden.", "Subject + don't + verb."),
      tr(ps, "grammar", "Make it negative: “I like fish.”", "I [don't|do not] like fish", "Don't + verb."),
      tr(ps, "grammar", "Make it a question: “You study English.”", "Do you study English", "Do + person + verb."),
      tr(ps, "translation", "Say it in English: “No trabajo los domingos.”", "I [don't|do not] work on Sundays", "Don't + verb; on + day."),
      di(b, "daily", "I'm not at home, but my keys are there.", "Be: I'm not, my keys are."),
    ],
    produce: pr(ps, "Describe a normal day: three things you do and two things you don't do.", "I do / I don't", "I get up at seven and I take the bus. I don't have breakfast at home. I work until five."),
  },

  "c1-nuance-1": {
    title: "Disagree without closing the door", goal: "I can soften a claim or a criticism so that it sounds careful and not weak.",
    learn: [
      ["Distance is a tool", "Fluent speakers control how strongly they commit to an idea. “This is wrong” closes a discussion. “This might be slightly misleading” opens one.", "", [["Sales dropped because of the price.", "A flat statement: you take full responsibility for it."], ["Sales would appear to have dropped because of the price.", "You report what the evidence suggests."]]],
      ["Four ways to create it", "Modal verbs (might, would, could). Reporting verbs (seem, appear, suggest). Tendency (tend to, on the whole). Past forms for present opinions (I was wondering, I wanted to ask).", "", [["People tend to overestimate the risk.", ""], ["I was hoping you could look at this.", "Past form, present meaning: more polite."], ["I would argue that the opposite is true.", ""]], "One device per claim is enough. “It might perhaps seem that it could be…” sounds evasive."],
    ],
    notice: ch(hd, "work", "Which version criticises the plan and still keeps the conversation going?", ["The plan ignores the budget.", "The plan doesn't seem to take the budget fully into account.", "Maybe possibly the plan could perhaps have some kind of issue."], 1, "It names the problem clearly, with one device (seem) and a limit (fully)."),
    guided: [
      ch(hd, "study", "Choose the cautious option. The results ___ that sleep affects memory.", ["suggest", "demonstrate without doubt", "are suggesting to"], 0, "“Suggest” presents evidence without claiming proof. It is followed by “that”.", "You have evidence, not proof."),
      ty(hd, "work", "Customers ___ to prefer shorter forms. (as a general tendency)", "tend", "“Tend to” describes a pattern and allows exceptions.", "Four letters, followed by “to”."),
      ch(hd, "work", "You want a favour from a senior colleague. Which is the most tactful?", ["I want you to read my draft.", "I was wondering if you could have a look at my draft.", "You will read my draft, won't you?"], 1, "The past form “was wondering” gives the other person room to say no."),
      fx(hd, "study", "It would seems that the data is incomplete.", "seems", "After “would”, use the base form: it would seem."),
    ],
    context: [
      rd(hd, "media", "The minister's speech was, on the whole, well received, although some listeners appeared less than convinced by the figures on housing.", "What does the writer imply about the housing figures?", ["Everybody believed them", "Some people doubted them", "They were not mentioned"], 1, "“Less than convinced” is a careful way of saying that they had doubts."),
      dg(hd, "work", [["A", "So, what did you think of my proposal?"], ["B", "I like the direction. I'd just question whether the timeline is entirely realistic."]], "What is B's real message?", ["The timeline is too short", "The proposal is perfect", "The direction is wrong"], 0, "“Question whether… entirely realistic” is a softened way of saying it isn't realistic."),
      sh(hd, "work", "I would argue that the opposite is true."),
    ],
    recall: [
      tr(hd, "register", "Soften it with “seem”: “You have misunderstood the question.”", "You seem to have misunderstood the question|It seems [that|] you have misunderstood the question", "Seem + to have + past participle refers to the past."),
      tr(hd, "register", "Soften it with “tend to”: “Managers avoid this topic.”", "Managers tend to avoid this topic", "Tend to + base form."),
      tr(hd, "register", "Make it more tactful. Start with “I was wondering if”: “Can you move the meeting?”", "I was wondering if you [could|would|might] move the meeting", "Past form for a present request."),
      ty(hd, "study", "There ___ to be a link between the two. (look like; be probably true)", "[seems|appears]", "“There seems to be” avoids stating it as a fact."),
      di(hd, "study", "The evidence would suggest otherwise.", "Would + suggest adds distance."),
    ],
    produce: pr(hd, "A colleague has sent you a plan you disagree with. Reply in three or four sentences: recognise something good, then question one point without sounding aggressive or vague.", "distancing language", "I think the overall approach works well. I'd just question whether two weeks is entirely realistic, as clients tend to reply slowly in August."),
  },
  "c1-nuance-2": {
    title: "Put the weight where you want it", goal: "I can restructure a sentence to highlight the part that matters.",
    learn: [
      ["Order carries meaning", "In speech you can stress a word. In writing, and in careful speech, you change the structure. Both sentences below give the same information, but the second one corrects an assumption.", "", [["Marta paid the bill.", "Neutral."], ["It was Marta who paid the bill.", "Not Luis, as you may think."]]],
      ["What… is…", "Start with what the listener is waiting for, and finish with the key word.", "", [["I need some time.", ""], ["What I need is some time.", "The focus falls on “some time”."], ["What surprised me was how calm she was.", ""]], "Use “what”, not “that”: What I like is… and never “That I like is…”, a frequent transfer from Spanish “lo que”."],
      ["All… and The thing…", "“All” means “the only thing”. “The thing / reason / place” works in the same way.", "", [["All I want is a quiet weekend.", "Only that, nothing more."], ["The reason I called is that we have a problem.", ""]]],
    ],
    notice: ch(cl, "work", "“It was on Friday that he resigned.” What is the speaker insisting on?", ["The person", "The day", "The fact that he resigned"], 1, "The element after “It was” receives the focus: Friday, and not another day."),
    guided: [
      ch(cl, "friends", "___ I don't understand is why she left.", ["That", "What", "Which"], 1, "Spanish “lo que” is “what” here.", "Think of “lo que”."),
      ty(cl, "home", "___ I want is a cup of coffee. (the only thing)", "All", "“All I want” means “the only thing I want”.", "Three letters."),
      ch(cl, "work", "“Did Tom design it?” “No, ___ who designed it.”", ["it was Sara", "Sara was", "what Sara was"], 0, "It was + focus + who corrects the assumption.", "Begin with “it was”."),
      fx(cl, "study", "That I need is a better dictionary.", "That", "Use “What”: What I need is a better dictionary."),
    ],
    context: [
      rd(cl, "media", "Critics blamed the script. What actually sank the film, however, was its marketing: nobody outside the capital knew it existed.", "According to the writer, why did the film fail?", ["The script was bad", "It was badly promoted", "It was only shown in the capital"], 1, "“What actually sank the film was its marketing” rejects the critics' explanation."),
      dg(cl, "work", [["A", "So you're unhappy with the salary?"], ["B", "No, the salary's fine. What bothers me is that nobody asked for our opinion."]], "What is B's complaint?", ["The salary", "Not being consulted", "Too many opinions"], 1, "The cleft moves the focus from the salary to the lack of consultation."),
      sh(cl, "work", "What bothers me is that nobody asked us."),
    ],
    recall: [
      tr(cl, "register", "Emphasise the last part. Start with “What”: “I admire her patience.”", "What I admire is her patience", "What + subject + verb + is + focus."),
      tr(cl, "register", "Correct an assumption. Start with “It was”: “Ana told me.”", "It was Ana [who|that] told me", "It was + person + who / that."),
      tr(cl, "register", "Start with “All”: “I only need ten minutes.”", "All I need is [ten|10] minutes", "All = the only thing."),
      tr(hd, "register", "Soften it with “seem”: “What matters is the price.”", "What seems to matter is the price|What matters seems to be the price", "You can combine focus and distance."),
      di(cl, "friends", "What I like about him is his honesty.", "What + clause + is + focus."),
    ],
    produce: pr(cl, "People often misunderstand something about your job, your city or your generation. Correct them. Use at least two focusing structures.", "cleft sentences", "People think teachers have long holidays. What they don't see is the marking. It's the evenings that are really hard."),
  },

  "c2-irony-1": {
    title: "Saying less to mean more", goal: "I can recognise and use understatement and judge how strong the real message is.",
    learn: [
      ["Not bad can mean excellent", "Understatement makes a statement weaker than the facts. Listeners are expected to notice the gap and repair it. It is frequent in British English, in criticism and in self-deprecation.", "", [["It's a bit warm.", "Said at 42 degrees: it is unbearable."], ["She's not without talent.", "She is clearly talented."], ["The meal was not exactly cheap.", "It was very expensive."]]],
      ["The grammar of holding back", "Double negatives (not unreasonable), “not exactly”, “not the most…”, “hardly”, “something of a”, “a little”. The structure says “slightly”, and the context says “very”.", "", [["He's not the most punctual person.", "He is always late."], ["We had something of a disagreement.", "It was a serious argument."]], "The effect depends on shared knowledge. With people who don't know the facts, you may simply be misunderstood."],
    ],
    notice: ch(li, "travel", "After a nine-hour delay, a passenger says: “Not the smoothest of journeys.” What does the passenger mean?", ["The trip was fairly good", "The trip was awful", "The road was bad"], 1, "The gap between nine hours and “not the smoothest” carries the meaning."),
    guided: [
      ch(li, "work", "Which sentence is an understatement about a disastrous meeting?", ["It was a catastrophe.", "It didn't go entirely to plan.", "It went to plan."], 1, "“Not entirely” admits a small part of a big problem.", "Look for the weakest true statement."),
      ty(li, "media", "Her argument is not ___ merit. (opposite of “with”)", "without", "Not without = with. It admits a quality while keeping some distance.", "One word, seven letters."),
      ch(li, "friends", "Your friend wins an international prize and says: “It went OK.” A natural reply is:", ["Only OK? What a pity.", "“OK”? You won!", "Next time it will be better."], 1, "You repair the understatement and celebrate with your friend."),
      fx(li, "work", "It was hardly not a success.", "not", "“Hardly” is already negative: It was hardly a success."),
    ],
    context: [
      rd(li, "media", "The author spent eleven years on this novel, and one does rather feel every one of them.", "What is the reviewer's opinion?", ["The novel is carefully written", "The novel is slow and heavy", "The novel needed more time"], 1, "“One does rather feel every one of them” suggests that reading it seems to last eleven years."),
      dg(li, "work", [["A", "How did the client take the news about the delay?"], ["B", "Let's say she wasn't overjoyed."]], "How did the client react?", ["She was very angry", "She was moderately happy", "She didn't react"], 0, "“Let's say” signals that the words are weaker than the facts."),
      sh(li, "work", "It didn't go entirely to plan."),
    ],
    recall: [
      tr(li, "register", "Understate it with “not exactly”: “The hotel was dirty.” Use the adjective “clean”.", "The hotel was not exactly clean|The hotel wasn't exactly clean", "Not exactly + the positive adjective."),
      tr(li, "register", "Understate it with “not the most” + adjective: “He is rude.” Use “polite”.", "[He is|He's] not the most polite [person|of people|man|]|He isn't the most polite [person|of people|man|]", "Not the most + positive adjective."),
      ty(li, "study", "His request is not ___. (a double negative: in fact, it is reasonable)", "unreasonable", "Not + un- = a cautious yes."),
      tr(cl, "register", "Add focus. Start with “What”: “Her calm impressed me.”", "What impressed me was her calm", "What + verb + was + focus."),
      di(li, "friends", "He's not without his charms.", "Not without = with."),
    ],
    produce: pr(li, "Describe a disastrous trip, dinner or first day at work, using only understatement. A reader should realise how bad it really was.", "understatement", "The flight was a little late, by about a day. The hotel was not exactly what the photos suggested, in that it had no roof."),
  },
  "c2-irony-2": {
    title: "When words mean the opposite", goal: "I can detect irony in speech and writing, and explain what signals it.",
    learn: [
      ["Irony needs a clash", "We read a sentence as ironic when it clashes with the facts, with what we know about the speaker or with the register around it.", "", [["Lovely weather!", "Said while the rain comes in through the window."], ["What a generous offer: a free pen.", "The praise is too big for the object."]]],
      ["Signals to look for", "Exaggerated praise, over-formal words for trivial facts, precise numbers where nobody needs them, “of course”, “no doubt”, “apparently”, and quotation marks around a word.", "", [["The “luxury” suite had a window, no doubt.", ""], ["He graciously allowed us to pay.", "“Graciously” does not fit the action."]], "In writing the voice disappears. If the reader may take it literally, rewrite it. In formal or intercultural contexts, irony often fails."],
      ["Irony is not a lie", "A liar wants you to believe the words. An ironic speaker wants you to see through them. Sarcasm is irony aimed at a person to hurt.", "", [["Oh, great. Another meeting.", "Irony about a situation."], ["Well done, genius.", "Sarcasm aimed at a person."]]],
    ],
    notice: ch(ir, "travel", "“The airline kindly offered us a biscuit after fourteen hours.” Which word signals the irony?", ["airline", "kindly", "after"], 1, "“Kindly” praises an act that is far too small after fourteen hours."),
    guided: [
      ch(ir, "media", "Which review is ironic?", ["The sound was poor, and the seats were hard.", "Bring a cushion, a torch and, ideally, another film.", "The film lasts two hours."], 1, "The practical advice pretends to help, but it says that the film is terrible.", "Which one pretends to do something else?"),
      ch(ir, "work", "An email says: “Thank you for your prompt reply, which arrived this morning, three weeks later.” What is the tone?", ["Grateful", "Ironic", "Neutral"], 1, "“Prompt” clashes with “three weeks later”.", "Compare the adjective with the fact."),
      ty(ir, "media", "The ___ “expert” had never seen a computer. (a word that shows doubt: so-…)", "so-called", "“So-called” shows that you don't accept the label.", "Two parts joined by a hyphen."),
      fx(ir, "friends", "Oh, brilliant! That's just the what I needed: another bill.", "the", "The fixed ironic phrase is “just what I needed”."),
    ],
    context: [
      rd(ir, "media", "The council has solved the parking problem with admirable simplicity: it has removed the car park.", "What does the writer think of the solution?", ["It is simple and effective", "It is absurd", "It is too expensive"], 1, "“Admirable simplicity” clashes with a measure that makes the problem worse."),
      dg(ir, "home", [["A", "I've only burnt one side of the toast."], ["B", "Michelin will be calling any minute now."]], "What does B mean?", ["A restaurant guide is going to phone", "A is a terrible cook", "The toast is excellent"], 1, "The praise is absurdly big, so it is friendly mockery."),
      sh(ir, "friends", "Oh, that's just what I needed."),
    ],
    recall: [
      tr(ir, "register", "Show doubt with “so-called”: “The expert was wrong.”", "The so-called expert was wrong", "So-called goes before the noun."),
      ty(ir, "friends", "Rain on my only free day. That's ___ what I needed! (four letters)", "just", "“Just what I needed” is a fixed ironic phrase."),
      ty(li, "media", "The plot is not ___ original. (understatement; it starts with “ex”)", "exactly", "“Not exactly original” means it has been done many times."),
      tr(cl, "register", "Add focus. Start with “What”: “His tone annoyed me.”", "What annoyed me was his tone", "What + verb + was + focus."),
      di(ir, "work", "He graciously allowed us to pay.", "Praise that doesn't fit the action."),
    ],
    produce: pr(ir, "Write a short ironic review of a bad product, a bad service or a boring event. Praise it in a way that makes the criticism clear, without insulting anybody.", "irony", "The instructions come in nine languages, and I can confirm they are equally mysterious in all of them."),
  },
};
