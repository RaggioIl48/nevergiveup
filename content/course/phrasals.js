// Phrasal verbs, one entry per verb and one sense per meaning. Every sense is a separate thing to learn.
// Markup: {…} marks the verb and its particle in examples. [a|b] lists accepted variants; [a|] makes "a" optional.
// not: wrong options for the first example, chosen by hand so that none of them is also correct.
const V = (pv, forms, senses, extra = {}) => ({ id: pv.replaceAll(" ", "-"), term: pv, type: "pv", ...forms, ...extra, senses });
const S = (id, level, grammar, pattern, def, es, data) => ({ id, level, grammar, pattern, def, es, ...data });
const I = "intransitive";
const SEP = "separable";
const INS = "inseparable";

export const phrasals = [
  V("take off", { past: "took", pp: "taken" }, [
    S("leave-ground", "A2", I, "a plane takes off", "leave the ground and start flying", "despegar", {
      ex: [["travel", "The plane {takes off} at eight."], ["story", "We {took off} in the middle of a storm."], ["work", "The pilot waited an hour before {taking off}."]],
      not: ["takes up", "turns off", "gets on"],
      trap: ["The plane took off the airport.", "The plane took off from the airport.", "With planes, “take off” has no object. Use “from” for the place."],
      tense: ["Put it in the past: “The plane takes off on time.”", "The plane took off on time"],
      formal: ["The aircraft departed at noon.", "The [aircraft|plane] took off at noon"],
      tr: ["El avión despega a las seis.", "The plane takes off at [six|6|six o'clock]"],
      dlg: ["travel", [["A", "Why are we still on the ground?"], ["B", "There's too much wind. The captain says we'll take off in twenty minutes."]], "What are they waiting for?", ["The plane to leave the ground", "The plane to land", "Their bags to arrive", "The passengers to get off"], 0],
      ask: "Describe the last time you were on a plane or at an airport. What happened before and after you took off?",
    }),
    S("remove", "A2", SEP, "take something off · take off something · take it off", "remove clothes or something you are wearing", "quitarse (ropa)", {
      ex: [["home", "{Take off} your shoes before you come in."], ["health", "The doctor asked me to {take} my shirt {off}."], ["friends", "It was so hot that she {took off} her jacket."]],
      not: ["Take up", "Turn off", "Get off"],
      trap: ["Your coat is wet. Take off it.", "Your coat is wet. Take it off.", "A pronoun (it, them) always goes in the middle: take it off."],
      tense: ["Use the present continuous: “He takes off his boots.”", "[He is|He's] taking [off his boots|his boots off]"],
      formal: ["Please remove your hat.", "Please take [off your hat|your hat off]|Take [off your hat|your hat off] [please|]"],
      tr: ["Quítate los zapatos.", "Take [off your shoes|your shoes off]"],
      dlg: ["home", [["A", "Your feet look wet."], ["B", "They are. Can I leave these by the door?"], ["A", "Of course. Take them off and I'll get you some socks."]], "What will B probably do next?", ["Put on a coat", "Remove the wet shoes", "Leave the house", "Wash the floor"], 1],
      ask: "What do people take off when they enter a house in your country? What about in a doctor's office?",
    }),
    S("succeed", "B2", I, "a business, career or idea takes off", "suddenly become successful or popular", "tener éxito de golpe", {
      ex: [["work", "Her online shop really {took off} last year."], ["media", "The song {took off} after a famous dancer used it."], ["study", "Online courses {have taken off} since the pandemic."]],
      not: ["turned on", "put off", "let down"],
      trap: ["His career took off it in 2020.", "His career took off in 2020.", "In this meaning there is no object: the career itself takes off."],
      tense: ["Put it in the present perfect: “The app took off.” Use “has”.", "The app has taken off"],
      formal: ["The project suddenly became successful.", "The project suddenly took off|The project [really|] took off [suddenly|]"],
      tr: ["Su negocio despegó el año pasado.", "[His|Her|Their|Your] business [really|] took off last year"],
      dlg: ["work", [["A", "I hear you've hired three more people."], ["B", "We had to. Things were quiet for months, and then orders took off in May."]], "What happened in May?", ["Orders suddenly increased", "Orders were cancelled", "Three people left", "The company closed"], 0],
      ask: "Think of a product, app or person that suddenly became popular. Why do you think it took off?",
    }),
    S("time-off", "B1", SEP, "take + a day, a week, time + off (work)", "spend time away from work", "tomarse días libres", {
      fixedObject: true,
      ex: [["work", "I'm {taking} Friday {off}."], ["home", "He {took} two days {off} when his son was born."], ["health", "You look tired. {Take} some time {off}."]],
      gapEx: "You look ill. You should ___ a few days ___ work.", gapAnswer: "take … off", not: ["take … out", "have … up", "get … away"],
      trap: ["I took off a week holidays.", "I took a week off.", "The time goes in the middle: take a week off. You don't need “holidays”."],
      tense: ["Put it in the past: “She takes Monday off.”", "She took Monday off"],
      tr: ["Me tomé dos días libres.", "I took two days off"],
      dlg: ["work", [["A", "Can you finish the report by Thursday?"], ["B", "I'm taking Thursday and Friday off, so I'll send it on Wednesday."]], "When will B be away from work?", ["Wednesday", "Only Thursday", "Thursday and Friday", "The whole week"], 2],
      ask: "If you could take a month off work or study, what would you do?",
    }),
    S("imitate", "C1", SEP, "take someone off (mainly British)", "copy the way someone speaks or behaves, to be funny", "imitar, parodiar", {
      ex: [["media", "The comedian {took off} the president perfectly."], ["friends", "She can {take} all our teachers {off}."], ["work", "He was {taking off} the boss when she walked in."]],
      not: ["took up", "turned down", "set up"],
      trap: ["He took off to his brother.", "He took off his brother.", "The person is a direct object. Don't add “to”, even though Spanish says “imitó a”."],
      tense: ["Put it in the past: “She takes off the manager.”", "She took [off the manager|the manager off]"],
      tr: ["Él imita a su jefe muy bien.", "He takes [off his boss|his boss off] [very|really] well"],
      ask: "Is it ever funny to take someone off? When does it become unkind?",
    }),
  ], { note: "The same two words cover five ideas. Ask yourself what the subject is: a plane, a person with clothes, a business, a worker or a comedian.", compare: [["take up", "“Take off” your coat is about removing it. “Take up” yoga is about starting a hobby."]] }),

  V("turn off", {}, [
    S("switch-off", "A2", SEP, "turn something off · turn off something · turn it off", "stop a machine, light or tap from working", "apagar, cerrar (el grifo)", {
      ex: [["home", "{Turn off} the lights before you leave."], ["media", "He {turned} his phone {off} during the film."], ["work", "Don't forget to {turn off} the printer."]],
      not: ["Take off", "Get off", "Look after"],
      trap: ["The TV is on. Can you turn off it?", "The TV is on. Can you turn it off?", "The pronoun goes between the verb and the particle."],
      tense: ["Put it in the past: “I turn off the alarm.”", "I turned [off the alarm|the alarm off]"],
      formal: ["Please deactivate the alarm.", "Please turn [off the alarm|the alarm off]|Turn [off the alarm|the alarm off] [please|]"],
      tr: ["¿Puedes apagar la luz?", "[Can|Could] you turn [off the light|the light off|off the lights|the lights off] [please|]"],
      dlg: ["home", [["A", "Something's burning!"], ["B", "It's the rice. Quick, turn it off!"]], "What should A turn off?", ["The lights", "The cooker", "The music", "The water"], 1],
      ask: "What do you turn off before you go to bed? Is there anything you always forget?",
    }),
  ], { compare: [["close", "Spanish “cerrar” changes in English: you close a door, but you turn off a tap or a machine."]] }),

  V("turn up", {}, [
    S("volume", "A2", SEP, "turn something up · turn it up", "make something louder, hotter or stronger", "subir (volumen, temperatura)", {
      ex: [["media", "{Turn up} the radio! I love this song."], ["home", "It's cold. Let's {turn} the heating {up}."], ["study", "I {turned up} the volume to hear the dialogue."]],
      not: ["Turn down", "Take off", "Put off"],
      trap: ["I can't hear it. Rise the volume.", "I can't hear it. Turn the volume up.", "Spanish “subir el volumen” is “turn up the volume”. “Rise” has no object."],
      tense: ["Put it in the past: “She turns up the music.”", "She turned [up the music|the music up]"],
      formal: ["Please increase the volume.", "Please turn [up the volume|the volume up]|Turn [up the volume|the volume up] [please|]"],
      order: ["study", "I turned up the volume to hear the dialogue.", "I turned the volume up to hear the dialogue."],
      tr: ["Sube el volumen, por favor.", "Turn [up the volume|the volume up], please|Please turn [up the volume|the volume up]|Turn [up the volume|the volume up]"],
      dlg: ["home", [["A", "Are you cold?"], ["B", "Freezing. Do you mind if I turn the heating up a bit?"]], "What does B want?", ["A warmer room", "A cooler room", "Louder music", "To go home"], 0],
      ask: "When do you turn your music up, and when do you keep it low?",
    }),
    S("arrive", "B1", I, "someone turns up (late, at a place)", "arrive, often late or without warning", "aparecer, presentarse", {
      ex: [["friends", "He {turned up} an hour late."], ["work", "Only six people {turned up} for the meeting."], ["story", "A stranger {turned up} at our door in the rain."]],
      not: ["turned down", "looked up", "got over"],
      trap: ["She turned up to my house at midnight.", "She turned up at my house at midnight.", "Use “at” for the place where someone turns up."],
      tense: ["Put it in the past: “They never turn up on time.”", "They never turned up on time"],
      formal: ["Nobody arrived at the party.", "[Nobody|No one] turned up [at|to|for] the party"],
      tr: ["Él siempre aparece tarde.", "He always turns up late"],
      dlg: ["friends", [["A", "How was your birthday dinner?"], ["B", "Great, until my ex turned up. Nobody had invited him!"]], "Why was B surprised?", ["Nobody came", "An uninvited person arrived", "The dinner was cancelled", "The music was loud"], 1],
      ask: "Have you ever waited for someone who turned up very late? What did you say?",
    }),
  ]),

  V("turn down", {}, [
    S("volume", "A2", SEP, "turn something down · turn it down", "make something quieter, cooler or weaker", "bajar (volumen, temperatura)", {
      ex: [["home", "{Turn down} the TV, please. The baby is asleep."], ["travel", "Can you {turn} the air conditioning {down}?"], ["friends", "The neighbours asked us to {turn down} the music."]],
      not: ["Turn up", "Look after", "Put on"],
      trap: ["The music is loud. Turn down it.", "The music is loud. Turn it down.", "The pronoun goes in the middle: turn it down."],
      tense: ["Put it in the past: “He turns down the heating.”", "He turned [down the heating|the heating down]"],
      formal: ["Please reduce the volume.", "Please turn [down the volume|the volume down]|Turn [down the volume|the volume down] [please|]"],
      tr: ["Baja la música, por favor.", "Turn [down the music|the music down], please|Please turn [down the music|the music down]|Turn [down the music|the music down]"],
      dlg: ["home", [["A", "I've got an exam tomorrow."], ["B", "Sorry, I didn't know. I'll turn it down right now."]], "What is the problem?", ["The room is cold", "The exam was cancelled", "There is too much noise", "The light is off"], 2],
      ask: "What would you say to a neighbour whose music is too loud? Be polite.",
    }),
    S("refuse", "B1", SEP, "turn an offer, an invitation or a person down", "say no to an offer or a request", "rechazar", {
      ex: [["work", "She {turned down} the job because of the hours."], ["friends", "I invited him, but he {turned} me {down}."], ["study", "The university {turned down} my application."]],
      not: ["turned up", "ran out of", "broke down"],
      trap: ["He turned down to come with us.", "He turned down our invitation.", "“Turn down” needs a noun (an offer, a job), not a verb."],
      tense: ["Put it in the past: “They turn down every offer.”", "They turned [down every offer|every offer down]"],
      formal: ["He rejected the proposal.", "He turned [down the proposal|the proposal down]"],
      tr: ["Rechacé la oferta.", "I turned [down the offer|the offer down]"],
      dlg: ["work", [["A", "Did you take the job in Madrid?"], ["B", "I turned it down. The pay was good, but I'd never see my family."]], "Why isn't B going to Madrid?", ["The pay was low", "The company said no", "B wanted to be near the family", "B lost the letter"], 2],
      ask: "Talk about something you turned down. Would you make the same decision today?",
    }),
  ], { compare: [["refuse", "“Refuse” can take a verb: she refused to go. “Turn down” cannot: she turned down the trip."]] }),

  V("pick up", {}, [
    S("collect", "A2", SEP, "pick someone up · pick up someone (from a place)", "go somewhere to collect a person or a thing", "pasar a buscar, recoger", {
      ex: [["daily", "I {pick up} my daughter at four."], ["travel", "Can you {pick} me {up} from the airport?"], ["work", "He {picked up} the documents on his way to the office."]],
      not: ["look up", "take off", "get on"],
      trap: ["I'll pick up you at eight.", "I'll pick you up at eight.", "The pronoun goes in the middle: pick you up."],
      tense: ["Put it in the past: “She picks up the children at three.”", "She picked [up the children|the children up] at [three|3]"],
      formal: ["We will collect you at the station.", "[We will|We'll] pick you up [at|from] the station"],
      tr: ["¿Puedes pasar a buscarme a las ocho?", "[Can|Could] you pick me up at [eight|8]"],
      dlg: ["travel", [["A", "My train gets in at ten. Is there a bus that late?"], ["B", "Don't worry about the bus. I'll pick you up."]], "How will A get home from the station?", ["By bus", "In a taxi", "On foot", "With B"], 3],
      ask: "Who do you pick up, or who used to pick you up, from school? Describe the journey.",
    }),
    S("lift", "A2", SEP, "pick something up · pick it up", "take something from the floor or a surface with your hands", "levantar, recoger del suelo", {
      ex: [["home", "{Pick up} your toys, please."], ["daily", "She {picked} the keys {up} from the floor."], ["story", "He {picked up} the letter and opened it slowly."]],
      not: ["Put off", "Get on", "Turn up"],
      trap: ["You dropped your pen. Pick up it.", "You dropped your pen. Pick it up.", "The pronoun goes in the middle: pick it up."],
      tense: ["Use the present continuous: “He picks up the box.”", "[He is|He's] picking [up the box|the box up]"],
      tr: ["Recoge la ropa del suelo.", "Pick [up the clothes|the clothes up] [from|off] the floor"],
      dlg: ["home", [["A", "Be careful, there's glass on the floor."], ["B", "Don't pick it up with your hands. I'll get a brush."]], "What is B's advice?", ["Use a brush", "Wear shoes", "Use your hands", "Leave the glass there"], 0],
      ask: "You find a wallet in the street. You pick it up. What do you do next?",
    }),
    S("learn", "B1", SEP, "pick up a language, a habit or a skill", "learn something without formal lessons", "aprender sobre la marcha, pillar", {
      ex: [["travel", "I {picked up} some Italian while I was in Rome."], ["study", "Children {pick up} new words very quickly."], ["work", "You'll soon {pick} it {up} by watching the others."]],
      not: ["turned down", "gave up", "got over"],
      trap: ["I picked up English with a teacher at school for ten years.", "I picked up English by watching films.", "“Pick up” is for learning naturally, not through formal classes."],
      tense: ["Put it in the past: “She picks up accents easily.”", "She picked [up accents|accents up] easily"],
      formal: ["He acquired some bad habits at school.", "He picked [up some bad habits|some bad habits up] at school"],
      tr: ["Aprendí algo de francés viajando.", "I picked [up some French|some French up] [travelling|traveling|while I was travelling|while travelling]"],
      dlg: ["work", [["A", "I've never used this program. Is there a course?"], ["B", "No, but you'll pick it up in a couple of days. Just ask when you get stuck."]], "How does B think A will learn the program?", ["By taking a course", "By using it every day", "By reading a manual", "By changing jobs"], 1],
      ask: "What have you picked up in English from songs, series or friends, without studying it?",
    }),
  ]),

  V("look after", {}, [
    S("care", "A2", INS, "look after someone or something", "take care of a person, an animal or a thing", "cuidar", {
      ex: [["home", "My sister {looks after} my grandparents."], ["travel", "Who will {look after} the dog while we're away?"], ["health", "You need to {look after} your back."]],
      not: ["looks up", "looks forward to", "turns off"],
      trap: ["She looks the baby after.", "She looks after the baby.", "“Look after” is never separated."],
      tense: ["Put it in the past: “I look after my neighbour's cat.”", "I looked after my neighbour's cat"],
      formal: ["Nurses care for patients.", "Nurses look after [the|] patients"],
      tr: ["Cuido a mi hermano menor.", "I look after my [younger|little] brother"],
      dlg: ["home", [["A", "You look exhausted."], ["B", "I've been looking after my nephews all weekend. They never sleep!"]], "What did B do at the weekend?", ["Looked for a job", "Took care of children", "Slept a lot", "Visited a doctor"], 1],
      ask: "Who or what do you look after? What is the hardest part?",
    }),
  ], { compare: [["look for", "“Look after” means take care of. “Look for” means try to find."], ["look at", "“Look at” means direct your eyes to something."]] }),

  V("get on", { past: "got", pp: "got" }, [
    S("board", "A2", INS, "get on a bus, train, plane or bike", "enter a bus, train or plane, or sit on a bike", "subirse (a un transporte)", {
      ex: [["travel", "We {got on} the train just in time."], ["daily", "I {get on} the number 12 bus every morning."], ["story", "She {got on} her bike and disappeared."]],
      not: ["got over", "took off", "picked up"],
      trap: ["I got on the taxi.", "I got in the taxi.", "Get on for buses, trains and planes. Get in for cars and taxis."],
      tense: ["Put it in the past: “They get on the bus.”", "They got on the bus"],
      formal: ["Passengers may now board the plane.", "[Passengers|The passengers|You] [may|can] now get on the plane|[Passengers|The passengers|You] [may|can] get on the plane [now|]"],
      tr: ["Nos subimos al tren a las nueve.", "We got on the train at [nine|9]"],
      dlg: ["travel", [["A", "Excuse me, does this one go to the centre?"], ["B", "No, you need the 45. Don't get on this one or you'll end up at the airport."]], "Where are they?", ["At a bus stop", "In a taxi", "On a plane", "In a hotel"], 0],
      ask: "Describe your journey to work, school or the shops. What do you get on, and where do you get off?",
    }),
    S("relate", "B1", INS, "get on (well) with someone", "have a good relationship with someone", "llevarse bien", {
      ex: [["friends", "I {get on} well with my flatmates."], ["work", "She doesn't {get on} with her new boss."], ["story", "The two brothers never {got on} as children."]],
      not: ["put off", "turn up", "look after"],
      trap: ["I get on well to my cousin.", "I get on well with my cousin.", "Use “with” for the person."],
      tense: ["Put it in the past: “We get on really well.”", "We got on really well"],
      formal: ["They have a good relationship.", "They get on [well|really well|very well] [together|]"],
      tr: ["Me llevo bien con mis vecinos.", "I get on [well|very well|really well] with my neighbours"],
      dlg: ["friends", [["A", "Is it true you're moving in with your sister?"], ["B", "Yes. We used to fight all the time, but we get on really well now."]], "How is their relationship now?", ["Worse than before", "Good", "They don't speak", "The same as always"], 1],
      ask: "Who do you get on with best in your family, and why?",
    }),
  ]),

  V("give up", { past: "gave", pp: "given" }, [
    S("stop-trying", "B1", I, "give up", "stop trying because something is too difficult", "rendirse, darse por vencido", {
      ex: [["study", "Don't {give up}! You're nearly there."], ["story", "They searched all night, but then they {gave up}."], ["work", "After ten calls with no answer, I {gave up}."]],
      not: ["pick up", "turn up", "get over"],
      trap: ["I gave up to find my keys.", "I gave up looking for my keys.", "After “give up”, use the -ing form, not “to”."],
      tense: ["Put it in the past: “He never gives up.”", "He never gave up"],
      formal: ["The team refused to surrender.", "The team refused to give up"],
      tr: ["No te rindas.", "[Don't|Do not|Never] give up"],
      dlg: ["study", [["A", "I've failed my driving test three times. I'm useless."], ["B", "My mum passed on her fifth try. You can't give up now."]], "What does B want A to do?", ["Stop driving", "Try again", "Buy a car", "Ask for money"], 1],
      ask: "Tell me about something difficult you didn't give up on.",
    }),
    S("habit", "B1", SEP, "give up something · give up + -ing · give it up", "stop doing or having something you did regularly", "dejar (un hábito)", {
      ex: [["health", "My father {gave up} smoking last year."], ["daily", "I love coffee. I could never {give} it {up}."], ["friends", "She {has given up} sugar, so don't buy her chocolate."]],
      not: ["set up", "looked up", "broke down"],
      trap: ["He gave up to smoke.", "He gave up smoking.", "After “give up”, use the -ing form."],
      tense: ["Put it in the present perfect: “I gave up meat.” Use “have”.", "[I have|I've] given [up meat|meat up]"],
      order: ["health", "My father gave up smoking last year.", "My father gave smoking up last year."],
      formal: ["He stopped drinking alcohol.", "He gave up [drinking alcohol|drinking|alcohol]"],
      tr: ["Dejé de fumar hace dos años.", "I gave up smoking [two|2] years ago"],
      dlg: ["health", [["A", "Do you want a cigarette?"], ["B", "No, thanks. I gave up in January, and I already feel better."]], "What do we know about B?", ["B has never smoked", "B started smoking in January", "B doesn't smoke any more", "B feels ill"], 2],
      ask: "What habit would you like to give up? What makes it difficult?",
    }),
  ], { compare: [["take up", "Opposites: you take up a new hobby and give up an old habit."]] }),

  V("take up", { past: "took", pp: "taken" }, [
    S("hobby", "B1", SEP, "take up a hobby, a sport · take up + -ing · take it up", "start doing a new activity regularly", "empezar (una afición)", {
      ex: [["health", "He {took up} running to lose weight."], ["friends", "Let's {take up} salsa together."], ["home", "She {took} painting {up} when she retired."]],
      not: ["gave up", "turned down", "turned up"],
      trap: ["I took up to play the guitar.", "I took up the guitar.", "Use a noun or an -ing form: take up the guitar, take up playing the guitar."],
      tense: ["Put it in the past: “They take up tennis.”", "They took [up tennis|tennis up]"],
      formal: ["She started practising yoga in March.", "She took up [yoga|practising yoga|doing yoga] in March"],
      tr: ["Empecé a practicar natación el año pasado.", "I took [up swimming|swimming up] last year"],
      dlg: ["friends", [["A", "You're looking fit!"], ["B", "I've taken up boxing. I go twice a week, and I sleep like a baby."]], "What has changed in B's life?", ["B started a new sport", "B stopped boxing", "B had a baby", "B sleeps badly"], 0],
      ask: "What new activity would you like to take up this year? What do you need to start?",
    }),
  ], { compare: [["take off", "“Take up” yoga is starting it. “Take off” a jacket is removing it."], ["give up", "The opposite idea: stop doing something."]] }),

  V("put off", { past: "put", pp: "put" }, [
    S("postpone", "B1", SEP, "put something off · put off + -ing · put it off", "decide to do something later", "posponer, dejar para después", {
      ex: [["work", "They {put off} the meeting until Monday."], ["health", "I keep {putting off} going to the dentist."], ["study", "Do it now. Don't {put} it {off}."]],
      not: ["took off", "turned up", "put on"],
      trap: ["I put off to call her.", "I put off calling her.", "After “put off”, use the -ing form."],
      tense: ["Use the present continuous with “they”: “They put off the decision.”", "[They are|They're] putting [off the decision|the decision off]"],
      formal: ["We have to postpone the trip.", "We have to put [off the trip|the trip off]"],
      tr: ["Pospusieron la reunión.", "They put [off the meeting|the meeting off]"],
      dlg: ["work", [["A", "Are we still meeting today?"], ["B", "Laura's ill, so we've put it off until Thursday."]], "What has happened to the meeting?", ["It is finished", "It is later in the week", "It will never happen", "It is in another place"], 1],
      ask: "What do you usually put off? What finally makes you do it?",
    }),
    S("dislike", "B2", SEP, "put someone off (something)", "make someone stop liking or wanting something", "quitar las ganas, desanimar", {
      ex: [["travel", "The bad reviews {put} me {off} the hotel."], ["friends", "Don't be {put off} by his serious face."], ["study", "One boring teacher {put} her {off} history."]],
      gapEx: "The smell ___ me ___ my lunch.", gapAnswer: "put … off", not: ["took … off", "turned … up", "let … down"],
      trap: ["The price put off me.", "The price put me off.", "The person goes in the middle: put me off."],
      tense: ["Put it in the past: “The noise puts people off.”", "The noise put people off"],
      tr: ["El precio me quitó las ganas.", "The price put me off"],
      dlg: ["travel", [["A", "I thought you wanted to rent that flat."], ["B", "I did, but the smell in the kitchen put me off."]], "Why didn't B rent the flat?", ["It was too expensive", "Something unpleasant changed B's mind", "Someone else rented it", "It had no kitchen"], 1],
      ask: "What puts you off a restaurant, a film or a person?",
    }),
  ], { compare: [["call off", "“Put off” means later. “Call off” means never: the event is cancelled."]] }),

  V("look forward to", {}, [
    S("anticipate", "B1", INS, "look forward to + noun or -ing", "feel happy about something that is going to happen", "tener muchas ganas de", {
      ex: [["travel", "I'm {looking forward to} the holidays."], ["friends", "We're {looking forward to} seeing you."], ["work", "I {look forward to} hearing from you."]],
      not: ["looking after", "running out of", "turning up"],
      trap: ["I look forward to see you.", "I look forward to seeing you.", "Here “to” is a preposition, so the verb after it takes -ing."],
      tense: ["Put it in the past continuous: “She is looking forward to the party.”", "She was looking forward to the party"],
      formal: ["We await your reply with pleasure.", "[We are|We're] looking forward to your reply|We look forward to your reply"],
      tr: ["Tengo muchas ganas de verte.", "[I'm|I am] [really|] looking forward to seeing you"],
      dlg: ["work", [["A", "When do you start the new job?"], ["B", "On Monday. I was nervous at first, but now I'm really looking forward to it."]], "How does B feel now?", ["Excited", "Bored", "Angry", "Tired"], 0],
      ask: "What are you looking forward to this month? Explain why.",
    }),
  ]),

  V("look up", {}, [
    S("search", "B1", SEP, "look something up (in, on) · look it up", "find information in a book or online", "buscar (información)", {
      ex: [["study", "{Look up} the word if you don't know it."], ["travel", "I {looked} the address {up} on my phone."], ["work", "She {looked up} the client's number."]],
      not: ["Look after", "Turn up", "Set up"],
      trap: ["I looked up my keys everywhere.", "I looked for my keys everywhere.", "“Look up” is for information. “Look for” is for things you have lost."],
      tense: ["Put it in the past: “He looks up the train times.”", "He looked [up the train times|the train times up]"],
      formal: ["Please check the meaning in a dictionary.", "[Please|] look [up the meaning|the meaning up|it up] in a dictionary"],
      tr: ["Busca la palabra en el diccionario.", "Look [up the word|the word up] in the dictionary"],
      dlg: ["travel", [["A", "Is the museum open on Mondays?"], ["B", "I'm not sure. Let me look it up."]], "What will B do?", ["Visit the museum", "Search for the opening days", "Look out of the window", "Go home"], 1],
      ask: "What was the last thing you looked up online? What did you discover?",
    }),
  ], { compare: [["look for", "“Look up” information, “look for” objects and people."]] }),

  V("find out", { past: "found", pp: "found" }, [
    S("discover", "B1", SEP, "find something out · find out something · find out + that, what, where, if…", "get information that you didn't know", "averiguar, enterarse", {
      ex: [["work", "I {found out} that the office was closed."], ["friends", "She'll be angry when she {finds out}."], ["travel", "Can you {find out} what time the museum opens?"]],
      not: ["looked after", "gave up", "put off"],
      trap: ["I found out my glasses under the sofa.", "I found my glasses under the sofa.", "Find objects; find out facts."],
      tense: ["Put it in the past: “They find out the truth.”", "They found [out the truth|the truth out]"],
      formal: ["We need to discover what happened.", "We need to find out what happened"],
      tr: ["¿Cómo te enteraste?", "How did you find [out|it out|that out|out about it|out about that]"],
      order: ["friends", "She'll be angry when she finds out."],
      dlg: ["friends", [["A", "Who told you about the surprise party?"], ["B", "Nobody. I found out when I saw the cake in the fridge."]], "How did B learn about the party?", ["A friend told B", "B saw a cake", "B read a message", "B is still not aware of it"], 1],
      ask: "Have you ever found out a secret by accident? What was it, and what did you do?",
    }),
  ], { compare: [["find", "You find your keys (an object) and find out the truth (a fact)."]] }),

  V("run out of", { past: "ran", pp: "run" }, [
    S("finish", "B1", INS, "run out of something", "use all of something, so there is none left", "quedarse sin", {
      ex: [["home", "We've {run out of} milk."], ["travel", "The car {ran out of} petrol on the motorway."], ["work", "Hurry, we're {running out of} time."]],
      not: ["come up with", "looked after", "looked forward to"],
      trap: ["The milk ran out of.", "We ran out of milk.", "The person runs out of the thing. If the thing is the subject, drop “of”: the milk ran out."],
      tense: ["Put it in the past: “I always run out of ideas.”", "I always ran out of ideas"],
      formal: ["We have no money left.", "[We have|We've] run out of money|We ran out of money"],
      tr: ["Nos quedamos sin tiempo.", "We ran out of time|[We have|We've] run out of time"],
      dlg: ["home", [["A", "Shall I make an omelette?"], ["B", "You can't. We ran out of eggs yesterday."]], "Why can't A make an omelette?", ["There are no eggs", "The eggs are old", "B doesn't like eggs", "The cooker is broken"], 0],
      ask: "What do you often run out of at home? What do you do when it happens?",
    }),
  ]),

  V("work out", {}, [
    S("exercise", "B1", I, "work out (at the gym, three times a week)", "do physical exercise", "hacer ejercicio, entrenar", {
      ex: [["health", "I {work out} three times a week."], ["friends", "We used to {work out} together before work."], ["daily", "She listens to podcasts while she {works out}."]],
      not: ["look up", "put off", "turn down"],
      trap: ["I work out exercise every day.", "I work out every day.", "In this meaning it has no object: the exercise is already in the verb."],
      tense: ["Put it in the past: “He works out at home.”", "He worked out at home"],
      formal: ["She exercises every morning.", "She works out every morning"],
      tr: ["Entreno dos veces por semana.", "I work out [twice|two times] [a|per] week"],
      dlg: ["health", [["A", "Are you free after work?"], ["B", "I normally work out on Tuesdays, but I can skip the gym today."]], "What does B normally do on Tuesdays?", ["Works late", "Exercises", "Meets A", "Cooks dinner"], 1],
      ask: "Do you work out? If so, how? If not, how do you stay healthy?",
    }),
    S("solve", "B1", SEP, "work something out · work out how, what, why… · work it out", "find the answer by thinking or calculating", "resolver, entender, calcular", {
      ex: [["study", "I can't {work out} the answer to question five."], ["home", "We {worked out} the cost of the trip."], ["work", "Give me a minute. I'll {work} it {out}."]],
      not: ["run out of", "put off", "take off"],
      trap: ["I worked out to fix it.", "I worked out how to fix it.", "Before a verb, add a question word: work out how to…"],
      tense: ["Put it in the past: “She works out the total.”", "She worked [out the total|the total out]"],
      formal: ["We need to calculate the price.", "We need to work [out the price|the price out]"],
      tr: ["No puedo entender cómo funciona.", "I [can't|cannot|can not] work out how it works"],
      dlg: ["home", [["A", "How much do I owe you for the pizza?"], ["B", "It was 36 euros for three of us, plus drinks. Let me work it out."]], "What is B going to do?", ["Go to the gym", "Calculate the amount", "Order more food", "Pay for everybody"], 1],
      ask: "Describe a problem that took you a long time to work out.",
    }),
    S("end-well", "B2", I, "something works out (well, badly, for someone)", "have a good result in the end", "salir bien, funcionar", {
      ex: [["friends", "Don't worry. Everything will {work out}."], ["work", "The new job didn't {work out}, so he left."], ["story", "They tried living together, and it {worked out} well."]],
      not: ["turn down", "take up", "give up"],
      trap: ["The plan didn't work out it.", "The plan didn't work out.", "The plan is the subject, and there is no object."],
      tense: ["Use “will”: “It works out in the end.”", "[It will|It'll] work out in the end"],
      formal: ["I hope the move is successful for you.", "I hope the move works out [well|] for you"],
      tr: ["Todo salió bien al final.", "[Everything|It all] worked out [well|] in the end"],
      dlg: ["friends", [["A", "Are you and Dani still opening the café?"], ["B", "It didn't work out. The bank said no, and Dani moved away."]], "What happened to the plan?", ["It failed", "It was a success", "It starts next week", "It is now a bank"], 0],
      ask: "Talk about a plan that didn't work out the way you expected. What did you learn?",
    }),
  ]),

  V("get over", { past: "got", pp: "got" }, [
    S("recover", "B1", INS, "get over an illness, a shock or a person", "feel well or happy again after something bad", "recuperarse de, superar", {
      ex: [["health", "It took me a week to {get over} the flu."], ["friends", "He still hasn't {got over} his ex-girlfriend."], ["work", "She soon {got over} the shock of losing her job."]],
      not: ["take up", "put on", "turn down"],
      trap: ["I'm getting over from a cold.", "I'm getting over a cold.", "No “from”: recover from a cold, but get over a cold."],
      tense: ["Put it in the past: “She gets over the illness.”", "She got over the illness"],
      formal: ["He has recovered from the operation.", "[He has|He's] [got|gotten] over the operation"],
      tr: ["Todavía no superé la ruptura.", "[I still haven't|I still have not|I haven't|I have not] [got|gotten] over the [breakup|break-up]|[I haven't|I have not] [got|gotten] over the [breakup|break-up] yet"],
      dlg: ["health", [["A", "You sound terrible. Are you still ill?"], ["B", "I'm getting over it. Yesterday I couldn't even talk."]], "How is B?", ["Worse than yesterday", "Better than yesterday", "Completely well", "Not ill at all"], 1],
      ask: "What advice would you give a friend who can't get over a bad experience?",
    }),
  ]),

  V("carry on", { past: "carried", pp: "carried" }, [
    S("continue", "B1", I, "carry on · carry on + -ing · carry on with something", "continue doing something", "seguir, continuar", {
      ex: [["work", "Sorry to interrupt. Please {carry on}."], ["study", "She {carried on} reading until midnight."], ["health", "If you {carry on} like this, you'll get ill."]],
      not: ["break down", "look after", "put off"],
      trap: ["They carried on to talk.", "They carried on talking.", "Use the -ing form after “carry on”."],
      tense: ["Put it in the past: “He carries on working.”", "He carried on working"],
      formal: ["We continued with the lesson.", "We carried on with the lesson"],
      tr: ["Sigue caminando.", "Carry on walking"],
      dlg: ["travel", [["A", "Is this the right way to the beach?"], ["B", "Yes. Carry on past the church, and you'll see it on your left."]], "What should A do?", ["Go back", "Keep going", "Enter the church", "Turn left now"], 1],
      ask: "Think of a time you were tired but carried on. What kept you going?",
    }),
  ]),

  V("set up", { past: "set", pp: "set" }, [
    S("start", "B1", SEP, "set up a business, a meeting or equipment · set it up", "start a business or prepare something so it can be used", "montar, organizar, configurar", {
      ex: [["work", "They {set up} their own company in 2019."], ["home", "Can you help me {set up} the new TV?"], ["study", "I'll {set} a study group {up} for the exam."]],
      not: ["broke down", "turned up", "carried on"],
      trap: ["The printer is new. Can you set up it?", "The printer is new. Can you set it up?", "The pronoun goes in the middle: set it up."],
      tense: ["Use “will”: “She sets up a charity.”", "[She will|She'll] set [up a charity|a charity up]"],
      formal: ["He established a small business.", "He set [up a small business|a small business up]"],
      tr: ["Quiero montar mi propio negocio.", "I want to set [up my own business|my own business up]"],
      dlg: ["work", [["A", "Can we talk to the client this week?"], ["B", "Sure. I'll set up a call for Wednesday morning."]], "What will B do?", ["Cancel a call", "Organise a call", "Visit the client", "Repair the phone"], 1],
      ask: "If you could set up any business in your town, what would it be, and why?",
    }),
  ]),

  V("break down", { past: "broke", pp: "broken" }, [
    S("machine", "B1", I, "a car or a machine breaks down", "stop working because of a fault", "averiarse, estropearse", {
      ex: [["travel", "Our car {broke down} on the way to the airport."], ["home", "The washing machine {has broken down} again."], ["work", "If the lift {breaks down}, use the stairs."]],
      not: ["looked after", "turned down", "worked out"],
      trap: ["My car is broken down me.", "My car broke down.", "The machine is the subject, and there is no object."],
      formAlso: ["broke down"],
      tense: ["Put it in the past: “The bus breaks down.”", "The bus broke down"],
      formal: ["The machine stopped functioning.", "The machine broke down"],
      tr: ["Se averió el coche.", "[The|My] car [broke|has broken] down"],
      dlg: ["travel", [["A", "Where have you been? The film started an hour ago!"], ["B", "The bus broke down, so I had to walk."]], "Why was B late?", ["B forgot the film", "The bus had a fault", "The traffic was bad", "B woke up late"], 1],
      ask: "Has a car, a phone or a computer ever broken down at a bad moment? What did you do?",
    }),
    S("cry", "B2", I, "someone breaks down (in tears)", "lose control of your feelings and cry", "romper a llorar, derrumbarse", {
      ex: [["story", "When she heard the news, she {broke down}."], ["work", "He {broke down} in the middle of his speech."], ["friends", "I {broke down} in tears when my dog died."]],
      not: ["set up", "looked after", "took up"],
      trap: ["She broke down to cry.", "She broke down in tears.", "Use “in tears”, not “to cry”."],
      tense: ["Put it in the past: “He breaks down in court.”", "He broke down in court"],
      formal: ["He lost control and cried during the interview.", "He broke down [in tears|] during the interview"],
      tr: ["Ella rompió a llorar.", "She broke down [in tears|crying|]"],
      dlg: ["friends", [["A", "How was the funeral?"], ["B", "Hard. I was fine until my uncle spoke, and then I broke down."]], "What happened to B?", ["B left early", "B started crying", "B's car stopped", "B gave a speech"], 1],
      ask: "Is it acceptable to break down in public where you live? How do people react?",
    }),
  ]),

  V("bring up", { past: "brought", pp: "brought" }, [
    S("raise", "B1", SEP, "bring up a child · be brought up in, by…", "look after a child until they are an adult", "criar", {
      ex: [["home", "She {brought up} three children on her own."], ["story", "I was {brought up} in a small village."], ["friends", "They {brought} him {up} to respect everyone."]],
      not: ["grew up", "took off", "turned up"],
      trap: ["I grew up my children alone.", "I brought up my children alone.", "Children grow up. Parents bring them up."],
      tense: ["Make it passive: “My grandmother brought me up.” Start with: I", "I was brought up by my grandmother"],
      formal: ["His aunt raised him.", "His aunt brought him up"],
      tr: ["Me crié en Buenos Aires.", "I was brought up in Buenos Aires"],
      dlg: ["home", [["A", "Your Italian is perfect. Are you from Italy?"], ["B", "No, but my parents are. They brought us up speaking both languages."]], "Why does B speak Italian?", ["B was born in Italy", "B studied it at university", "B's parents used it at home", "B lives in Italy"], 2],
      ask: "Where were you brought up? How did that place influence you?",
    }),
    S("mention", "B2", SEP, "bring up a topic · bring it up", "start to talk about a subject", "sacar un tema", {
      ex: [["work", "Nobody wanted to {bring up} the question of money."], ["friends", "Please don't {bring} politics {up} at dinner."], ["study", "A student {brought up} an interesting point."]],
      not: ["break down", "turn up", "get over"],
      trap: ["It's a delicate topic. Don't bring up it.", "It's a delicate topic. Don't bring it up.", "The pronoun goes in the middle: bring it up."],
      tense: ["Put it in the past: “She brings up the problem.”", "She brought [up the problem|the problem up]"],
      formal: ["He mentioned the issue in the meeting.", "He brought [up the issue|the issue up] in the meeting"],
      tr: ["No saques ese tema.", "[Don't|Do not] bring [up that topic|that topic up|that up|up that subject|that subject up]"],
      dlg: ["friends", [["A", "Should I ask Marta about the divorce?"], ["B", "I wouldn't bring it up. Let her talk when she's ready."]], "What is B's advice?", ["Ask Marta directly", "Wait for Marta to mention it", "Invite Marta to dinner", "Write to Marta's husband"], 1],
      ask: "What topics should people never bring up on a first date or in a job interview? Why?",
    }),
  ], { compare: [["grow up", "I grew up in Lima (no object). My aunt brought me up (with an object)."]] }),

  V("come up with", { past: "came", pp: "come" }, [
    S("invent", "B2", INS, "come up with an idea, a plan or an answer", "think of an idea, a plan or a solution", "ocurrírsele, idear", {
      ex: [["work", "She {came up with} a brilliant solution."], ["study", "I can't {come up with} a title for my essay."], ["friends", "Who {came up with} that crazy idea?"]],
      not: ["ran out of", "broke down", "looked forward to"],
      trap: ["An idea came up with me.", "I came up with an idea.", "The person comes up with the idea, the opposite of Spanish “se me ocurrió”."],
      tense: ["Put it in the present perfect: “They came up with a plan.” Use “have”.", "[They have|They've] come up with a plan"],
      formal: ["We must devise a new strategy.", "We [must|have to|need to] come up with a new strategy"],
      tr: ["Se me ocurrió una idea.", "I came up with an idea"],
      dlg: ["work", [["A", "The client hates the name."], ["B", "Then we have until Friday to come up with another one."]], "What do they need to do?", ["Think of a new name", "Find a new client", "Finish work early on Friday", "Explain the name"], 0],
      ask: "Describe a good idea you came up with at home, at work or at school.",
    }),
  ]),

  V("let down", { past: "let", pp: "let" }, [
    S("disappoint", "B2", SEP, "let someone down", "disappoint someone by not doing what you promised", "decepcionar, fallar", {
      ex: [["friends", "I trusted you, and you {let} me {down}."], ["work", "We can't {let} our customers {down}."], ["home", "He felt he had {let down} his parents."]],
      gapEx: "You promised to come. Don't ___ me ___.", gapAnswer: "let … down", not: ["take … off", "look … after", "run … out"],
      trap: ["Don't let down me.", "Don't let me down.", "The person goes in the middle: let me down."],
      tense: ["Put it in the past: “She never lets me down.”", "She never let me down"],
      formal: ["He disappointed the whole team.", "He let [down the whole team|the whole team down]"],
      tr: ["No me falles.", "[Don't|Do not] let me down"],
      dlg: ["friends", [["A", "Is Tom bringing the speakers?"], ["B", "He said so, but he's let us down before. Let's borrow some just in case."]], "What does B think about Tom?", ["Tom is very reliable", "Tom may not do it", "Tom has no speakers", "Tom is not invited"], 1],
      ask: "Has someone ever let you down? How did you react?",
    }),
  ]),

  V("make up", { past: "made", pp: "made" }, [
    S("invent", "B2", SEP, "make up a story, an excuse · make it up", "invent a story or an excuse, often to trick someone", "inventar(se)", {
      ex: [["work", "He {made up} an excuse for being late."], ["home", "My dad used to {make up} stories at bedtime."], ["friends", "That isn't true! You're {making} it {up}."]],
      not: ["let down", "broke down", "turned up"],
      trap: ["It's a lie. She made up it.", "It's a lie. She made it up.", "The pronoun goes in the middle: made it up."],
      tense: ["Use the present continuous: “He makes up the whole story.”", "[He is|He's] making [up the whole story|the whole story up]"],
      formal: ["They fabricated the evidence.", "They made [up the evidence|the evidence up]"],
      tr: ["Se inventó una excusa.", "[He|She] made [up an excuse|an excuse up]"],
      dlg: ["friends", [["A", "He says he played football with Messi."], ["B", "He makes these things up. Last week he was friends with a princess."]], "What does B think?", ["The story is true", "The story is invented", "The princess is nice", "Messi was late"], 1],
      ask: "Make up a short excuse for arriving two hours late to a party. Be creative!",
    }),
    S("reconcile", "B2", I, "make up (with someone)", "become friends again after an argument", "reconciliarse, hacer las paces", {
      ex: [["friends", "They had a fight, but they {made up} the next day."], ["home", "My parents always {make up} before they go to sleep."], ["story", "Years later, the two sisters finally {made up}."]],
      not: ["set up", "came up with", "looked after"],
      trap: ["I made up to my friend.", "I made up with my friend.", "Use “with” for the person."],
      tense: ["Put it in the present perfect: “We made up.” Use “have”.", "[We have|We've] made up"],
      formal: ["The brothers were reconciled after the argument.", "The brothers made up after the argument"],
      tr: ["Hicimos las paces ayer.", "We made up yesterday"],
      dlg: ["friends", [["A", "Are you and Nina still not talking?"], ["B", "We made up on Sunday. She brought cake, and we both said sorry."]], "What is true now?", ["They are friends again", "They are still angry", "They have never argued", "They baked a cake together"], 0],
      ask: "What is the best way to make up with a friend after an argument?",
    }),
  ]),
];
