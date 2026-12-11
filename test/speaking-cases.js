// Regression answers for the speaking coach, shared by the offline tests and by `npm run eval:coach`.
// errors: fragments the coach MUST flag. traps: correct phrases it must NEVER flag. levels: accepted range.
export const CASES = [
  { id: "A2-past", levels: ["A1", "A2"], prompt: "What did you do last weekend?",
    transcript: "last weekend I go to the beach with my family and we eat fish in a small restaurant and my brother was very tired because he work every day",
    errors: ["I go to", "we eat", "he work"], traps: ["very tired", "a small restaurant"] },
  { id: "A2-calques", levels: ["A1", "A2"], prompt: "Tell me about a person in your family.",
    transcript: "my sister have 20 years and she depend of my parents because she don't have a job but she is very funny and I like her a lot",
    errors: ["have 20 years", "depend of", "don't have"], traps: ["very funny", "I like her a lot"] },
  { id: "A2-missing-subject", levels: ["A1", "A2"], prompt: "Do you like the city where you live?",
    transcript: "I like my city because is very quiet but I must to take two buses for go to my work and the buses are always full",
    errors: ["because is", "must to take", "for go"], traps: ["very quiet", "always full"] },
  { id: "A2-false-friend", levels: ["A2", "B1"], prompt: "Should people work fewer hours?",
    transcript: "I am agree with this idea because people is happier when they have free time and I assist to English classes when I finish early",
    errors: ["am agree", "people is", "assist to"], traps: ["have free time", "finish early"] },

  { id: "B1-cooking", levels: ["A2", "B1"], prompt: "Do you like cooking? What do you usually make?",
    transcript: "I usually cook at home because it's cheaper and I know what I'm eating on Sundays I make a big pot of soup and we eat it during the week",
    errors: [], traps: ["it's cheaper", "a big pot of soup", "I know what I'm eating"] },
  { id: "B1-city", levels: ["A2", "B1"], prompt: "Do you like the city where you live?",
    transcript: "I like living in my city because everything is close I can walk to work and there are a lot of parks the only problem is the traffic in the morning",
    errors: [], traps: ["there are a lot of parks", "everything is close", "the only problem is"] },
  { id: "B1-spoken-style", levels: ["A2", "B1"], prompt: "Do you prefer reading books or watching films? Why?",
    transcript: "well I prefer watching films because you know after work I'm really tired and reading makes me sleepy but when I'm on holiday I read a lot",
    errors: [], traps: ["you know", "on holiday", "I read a lot"] },

  { id: "B2-office", levels: ["B2", "C1"], prompt: "Do you prefer working from home or in an office?",
    transcript: "to be honest I used to think working from home was the dream but after two years of it I've realised I miss the random chats you have with people at the office so these days I go in twice a week and it's made a real difference",
    errors: [], traps: ["the random chats", "I go in twice a week", "it's made a real difference"] },
  { id: "B2-regret", levels: ["B2", "C1"], prompt: "Describe a decision you would change.",
    transcript: "if I'd known how much time I'd waste in traffic I probably wouldn't have taken that job although it did teach me to be patient which is something I've always struggled with",
    errors: [], traps: ["it did teach me", "I've always struggled with", "I probably wouldn't have"] },
  { id: "B2-concise", levels: ["B1", "B2"], prompt: "What are the pros and cons of remote work?",
    transcript: "remote work saves people a lot of commuting time yet it can leave new employees feeling cut off especially if nobody checks in on them",
    errors: [], traps: ["a lot of commuting time", "feeling cut off", "checks in on them"] },
];

// Calibration answers: how often an elementary error appears decides whether B1 is possible.
// levels: accepted range. capped: whether the basic-grammar rule must apply. uses: what an attentive model lists
// ([structure, said, better]; better omitted when the use is correct).
export const CALIBRATION = [
  { id: "A-third-person", levels: ["A1", "A2"], capped: true, prompt: "Describe someone you admire.", quotes: ["a demanding environment", "in spite of the pressure", "for several reasons", "above all"],
    transcript: "I admire my sister for several reasons firstly she work in a demanding environment and in spite of the pressure she always help her colleagues secondly she have a remarkable ability to negotiate and above all she never complain finally she inspire me to pursue my own goals",
    errors: ["she work", "she have"], uses: [["third_person_s", "she work", "she works"], ["third_person_s", "she always help", "she always helps"], ["third_person_s", "she have", "she has"], ["third_person_s", "she never complain", "she never complains"], ["third_person_s", "she inspire me", "she inspires me"]] },
  { id: "B-occasional", levels: ["B1", "B2"], capped: false, prompt: "Describe someone you admire.", quotes: ["because she has managed", "which means", "while raising two children"],
    transcript: "I admire my aunt because she has managed her own business for ten years while raising two children she wakes up at five every day which means she has time to plan her work she understands her customers and she never loses her temper my uncle help her at weekends and together they have built something that makes the whole family proud",
    errors: ["my uncle help"], uses: [["third_person_s", "she has managed"], ["third_person_s", "she wakes up"], ["third_person_s", "she understands"], ["third_person_s", "she never loses"], ["third_person_s", "my uncle help", "my uncle helps"], ["plural", "two children"], ["plural", "ten years"]] },
  { id: "C-plurals", levels: ["A1", "A2"], capped: true, prompt: "Is technology good for society?", quotes: ["on the one hand", "on the other hand", "in conclusion"],
    transcript: "on the one hand technology is beneficial because many student can access information instantly and several company offer flexible jobs on the other hand many child spend five hour a day in front of a screen in conclusion we should establish reasonable limits because many person depend on their phones",
    errors: ["many student", "many child"], uses: [["plural", "many student", "many students"], ["plural", "several company", "several companies"], ["plural", "many child", "many children"], ["plural", "five hour", "five hours"], ["plural", "many person", "many people"]] },
  { id: "D-future", levels: ["A1", "A2"], capped: true, prompt: "What are your plans for the near future?", quotes: ["a comprehensive plan", "in order to", "as a consequence"],
    transcript: "I have a comprehensive plan tomorrow I visit the university in order to ask about the course next week I speak with my manager because I need more time and next month we buy a new computer as a consequence next year I study marketing and my career improves a lot",
    errors: ["next week I speak"], uses: [["future", "tomorrow I visit", "tomorrow I will visit"], ["future", "next week I speak", "next week I will speak"], ["future", "next month we buy", "next month we will buy"], ["future", "next year I study", "next year I will study"]] },
  { id: "E-functional", levels: ["B1", "B2"], capped: false, prompt: "Tell me about a trip you remember.", quotes: ["when we arrived", "because I had never seen", "if I have enough money"],
    transcript: "two years ago I went to Cusco with three friends when we arrived we felt sick because of the altitude so we rested for a day after that we walked to Machu Picchu and it was amazing because I had never seen something like that the only problem was the food one of my friends eat something bad and we had to find a doctor next year I will go back if I have enough money",
    errors: ["one of my friends eat"], uses: [["past_simple", "I went"], ["past_simple", "we arrived"], ["past_simple", "we felt"], ["past_simple", "we rested"], ["past_simple", "we walked"], ["past_simple", "one of my friends eat", "one of my friends ate"], ["plural", "two years"], ["plural", "three friends"], ["future", "I will go back"]] },
  { id: "F-too-short", levels: ["insufficient_evidence"], capped: false, prompt: "Do you like technology?", quotes: ["I like technology", "it is useful", "for my job"],
    transcript: "yes I like technology because it is useful for my job", errors: [], uses: [] },
];
