// Level test, Writing and Speaking.
// build: the pieces in the right order; `also` lists other orders that are right too.
const build = (level, list) => list.map(([q, pieces, also = []], i) => ({ id: `wb.${level.toLowerCase()}-${i + 1}`, type: "build", level, q, pieces: pieces.split("|"), also }));

export const sentences = [
  ...build("A1", [
    ["Where do you live?", "I|live|in|a|small|flat"],
    ["What does your father do?", "He|is|a|bus|driver"],
    ["Do you have any pets?", "Yes,|I|have|two|cats"],
  ]),
  ...build("A2", [
    ["Why were you late?", "I|missed|the|first|bus"],
    ["What did you do on Sunday?", "We|went|to|the beach|by car", ["We went by car to the beach"]],
    ["Is your new phone good?", "It|is|much|better|than|my|old one"],
    ["Can you come on Friday?", "No,|I'm|going|to|be|at work"],
  ]),
  ...build("B1", [
    ["Do you know this area well?", "I've|lived|here|since|I|was|a child"],
    ["What happened to the window?", "It|was|broken|by|the boys|next door"],
    ["Which book did you choose?", "The one|that|you|told|me|about"],
    ["Are you coming to the party?", "I'll|come|if|I|finish|work|early", ["if I finish work early I'll come", "I'll come early if I finish work", "if I finish work I'll come early"]],
  ]),
  ...build("B2", [
    ["Did Ana say anything about the trip?", "She|asked|me|whether|I|had|booked|the hotel"],
    ["Why is there so much noise next door?", "They're|having|a new|kitchen|put in"],
    ["How was the interview?", "I|wish|I|had|prepared|for it|better", ["I wish I had prepared better for it", "I wish I had better prepared for it"]],
    ["Do you think Carla knows?", "She|can't|have|been|told|about|it"],
  ]),
  ...build("C1", [
    ["Was the strike expected?", "Not|until|Friday|did|anyone|mention|it"],
    ["How did the garden party go?", "Had|it|stayed|dry,|it|would|have|been|perfect", ["it would have been perfect had it stayed dry"]],
    ["What is the rule about visitors?", "Under|no|circumstances|should|they|be|left|alone", ["they should under no circumstances be left alone", "they should be left alone under no circumstances"]],
    ["What did the report recommend?", "It|recommended|that|the law|be|changed"],
  ]),
];

const email = (id, title, q) => ({ id: `we.${id}`, type: "email", title, q, min: 80 });
export const emails = [
  email("1", "An email to a friend", "You borrowed a jacket from your friend Kim for a party, and something happened to it. Write an email to Kim. In your email:\n• explain what happened to the jacket\n• apologise\n• suggest how you can solve the problem"),
  email("2", "An email to a teacher", "Your English class is going to start at 7 p.m. from next month, but you finish work at 7:30. Write an email to your teacher, Mr Reed. In your email:\n• explain the problem\n• suggest two possible solutions\n• say why the class is important to you"),
  email("3", "An email to a hotel", "Last week you stayed at the Lakeside Hotel, and you think you left something valuable in your room. Write an email to the manager. In your email:\n• say when you stayed there and in which room\n• describe the object and where it may be\n• ask how you can get it back"),
  email("4", "An email to a neighbour", "Your neighbour Alex practises the drums late at night, and you have to get up early. Write an email to Alex. In your email:\n• explain the situation politely\n• say how it affects you\n• propose an arrangement that works for both of you"),
];

const discussion = (id, title, teacher, posts) => ({ id: `wd.${id}`, type: "discussion", title, q: teacher, posts, min: 100 });
export const discussions = [
  discussion("1", "Cars in the city", "This week we are discussing cities. Some of them are closing their centres to private cars. Do you think this would be a good idea where you live? Why or why not?", [["Mia", "I support it. The air would be cleaner, and people would walk more. In my city the centre is so full of cars that nobody enjoys it."], ["Ben", "I'm not convinced. Many small shops depend on customers who arrive by car, and public transport isn't good enough everywhere."]]),
  discussion("2", "Phones at school", "Several countries have banned mobile phones in schools, even during breaks. Do you think this is the right decision? Explain your opinion.", [["Leo", "Yes, I do. When phones disappear, students talk to each other again, and teachers don't have to fight for their attention."], ["Ana", "I see it differently. Young people need to learn how to use a phone sensibly, and a ban doesn't teach them that."]]),
  discussion("3", "Working from home", "Many companies now let their employees work from home. Is this better for workers, or does it create new problems? Give your opinion.", [["Omar", "For me it's clearly better. People save hours of travel every week, and they can organise their day around their families."], ["Ivy", "It isn't so simple. At home you never really finish working, and new employees learn much less from their colleagues."]]),
  discussion("4", "Too many tourists", "Some popular destinations have started to limit the number of tourists who can visit each day. Do you agree with this kind of measure? Why or why not?", [["Nora", "I agree. When a place receives too many visitors, rents go up and the people who live there have to leave."], ["Paul", "I'd be careful. Thousands of families live from tourism, and a limit usually means that only rich people can travel."]]),
];

const repeat = (set, lines) => lines.map(([level, say], i) => ({ id: `sr.${set}-${i + 1}`, type: "repeat", set, level, script: [{ who: "A", text: say }] }));
export const repeats = [
  ...repeat(1, [
    ["A1", "The door is open."], ["A2", "We usually have lunch at home on Sundays."], ["A2", "There's a supermarket next to the station."],
    ["B1", "I was going to call you, but my battery was dead."], ["B2", "Although the tickets were expensive, the concert sold out within a few hours."],
    ["C1", "If the instructions had been clearer, we wouldn't have wasted the whole afternoon looking for the entrance."]]),
  ...repeat(2, [
    ["A1", "I like black coffee."], ["A2", "She bought a new phone last week."], ["A2", "Please put your bag under the seat."],
    ["B1", "Students who arrive late have to wait until the break."], ["B2", "The meeting has been moved to Thursday because two people can't attend."],
    ["C1", "What surprised the researchers most was how quickly the participants adapted to the new routine."]]),
  ...repeat(3, [
    ["A1", "My bus is late today."], ["A2", "The museum is free on the first Sunday."], ["A2", "If you need some help, press the red button."],
    ["B1", "You don't have to pay now if you book it online."], ["B2", "Most of the people I spoke to had never heard of the new rules."],
    ["C1", "The council has agreed to look at the proposal again, provided that local residents are properly consulted."]]),
];

const interview = (id, topic, questions) => questions.map((q, i) => ({ id: `si.${id}-${i + 1}`, type: "interview", set: id, topic, q, seconds: 45, script: [{ who: "A", text: q }] }));
export const interviews = [
  ...interview(1, "Places to live", ["Do you live in a big city or in a small town? Describe the place for me.", "What do you usually do there at the weekend, and what do you like best about it?", "Some people say that cities have become too crowded to live in. Do you agree? Why or why not?", "If you could change one thing to make life in cities better, what would it be, and what problems could that change cause?"]),
  ...interview(2, "Food", ["What do you usually eat on a normal day?", "Tell me about a meal that you remember well. What happened, and who was there?", "Many people today order food instead of cooking. Do you think this is a problem? Why or why not?", "Should governments make unhealthy food more expensive? What would be the advantages and the disadvantages?"]),
  ...interview(3, "Learning", ["What are you studying or learning at the moment, and why?", "Tell me about a teacher who was important to you. What did that person do?", "Do you think that people learn better alone or in a group? Explain your opinion.", "Some people believe that schools teach things we never use. How should schools decide what to teach?"]),
  ...interview(4, "Technology", ["How do you use your phone on a normal day?", "Tell me about a time when technology caused you a problem. How did you solve it?", "Do you think that people depend too much on technology? Why or why not?", "Imagine that a company wants to replace some of its workers with machines. What should it consider before it decides?"]),
];
