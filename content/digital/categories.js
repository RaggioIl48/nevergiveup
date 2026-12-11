// The eight categories and their topics. Small enough for the browser; the questions stay on the server.
// topic: [name, simple follow-up question (A1-B1), deeper one (B2-C2)]. The learner answers it aloud or in writing.
export const CATEGORIES = [
  { id: "internet", name: "Internet & Digital Life", short: "Internet", icon: "Globe", topics: {
    web: ["How the Web works", "What three websites do you open every day?", "Explain to a friend what happens when you open a web page."],
    search: ["Browsers and search engines", "What was the last thing you searched for?", "How do you decide which search result to trust?"],
    services: ["Digital services", "What do you do online: buy, watch, study?", "Which online service would be hardest for you to give up? Why?"],
    communication: ["Online communication", "Do you prefer messages or calls?", "When is a message worse than a conversation?"],
    history: ["Internet history", "How old were you when you first used the internet?", "How would your work or studies be different without the Web?"],
    evolution: ["How technology changes", "What old device do you remember?", "Which technology of today will look old in ten years?"],
  } },
  { id: "cybersecurity", name: "Cybersecurity", short: "Security", icon: "ShieldCheck", topics: {
    passwords: ["Password security", "Is your password long or short? (Don't say it!)", "How would you convince a friend to change a weak password?"],
    phishing: ["Phishing", "Who writes to you by email?", "Explain why phishing works even with clever people."],
    malware: ["Malware", "Do you update your phone?", "What should a small company do before an attack, not after?"],
    "two-factor": ["Two-factor authentication", "Which of your accounts ask you for a code?", "Is the extra step worth the time? Defend your answer."],
    scams: ["Online scams", "Do you know a person who lost money online?", "Why do victims feel ashamed, and who benefits from that?"],
    data: ["Data protection", "Where do you keep your photos?", "What should a company do in the first hour after a data breach?"],
    browsing: ["Safe browsing", "Do you use public Wi-Fi?", "How much convenience would you give up for more security?"],
  } },
  { id: "ai", name: "Artificial Intelligence", short: "AI", icon: "Bot", topics: {
    basics: ["What AI is", "Which app on your phone uses AI?", "What is the difference between seeming intelligent and being intelligent?"],
    learning: ["Machine learning", "How do you learn new words?", "Where can unfairness enter a system that learns from data?"],
    generative: ["Generative AI", "What picture would you ask an AI to make?", "Who should own a picture made with AI?"],
    chatbots: ["Chatbots", "Do you talk to chatbots? About what?", "When is it dishonest to hide that you are a machine?"],
    hallucinations: ["AI hallucinations", "Has an app ever given you a wrong answer?", "How would you check an answer that sounds perfect?"],
    deepfakes: ["Deepfakes", "Can you believe every video?", "How can we trust a recording in the age of deepfakes?"],
    responsible: ["Using AI responsibly", "When do you use AI to study?", "Which decisions should never be left to a machine?"],
    automation: ["Automation", "What job would you give to a robot?", "Who should pay when automation takes away a job?"],
  } },
  { id: "social", name: "Social Media", short: "Social", icon: "Users", topics: {
    networks: ["Social networks", "Which social network do you use most?", "What would you change in the app you use most?"],
    algorithms: ["Algorithms", "What does your phone show you every day?", "How could you find opinions that your feed hides from you?"],
    influencers: ["Influencers", "Who do you follow? Why?", "When does a recommendation become an advert?"],
    viral: ["Viral content", "What funny video did you see this week?", "Why does anger travel faster than good news?"],
    communities: ["Online communities", "What group would you like to join?", "What makes an online community healthy?"],
    habits: ["Healthy habits", "How many hours a day do you use your phone?", "Is it fair to blame users for addictive design?"],
    communication: ["Digital communication", "Do you use emojis? Which ones?", "How does tone get lost in writing?"],
  } },
  { id: "citizenship", name: "Digital Citizenship", short: "Citizenship", icon: "Handshake", topics: {
    footprint: ["Digital footprint", "What can people find about you online?", "Should old posts count against somebody? Why?"],
    bullying: ["Cyberbullying", "What can you say to a friend who is sad?", "Why do so many people watch and say nothing?"],
    identity: ["Digital identity", "Is your username your real name?", "Are you the same person online and offline?"],
    respect: ["Online respect", "What do you say when you disagree?", "How can you correct a person without humiliating them?"],
    privacy: ["Privacy", "Which photos do you never share?", "What does “I accept” really mean when nobody reads the terms?"],
    rights: ["Digital rights and responsibilities", "Do you ask before you use a photo?", "Should access to the internet be a right?"],
    netiquette: ["Netiquette", "How do you start an email to a teacher?", "Which rule of online behaviour would you add?"],
  } },
  { id: "media", name: "Media Literacy", short: "Media", icon: "Newspaper", topics: {
    fake: ["Fake news", "Where do you read the news?", "What makes a false story attractive?"],
    misinformation: ["Misinformation and disinformation", "What strange message did you receive this year?", "How would you answer a relative who shares a false story?"],
    checking: ["Fact-checking", "How do you check if something is true?", "When do you check a story, and when do you simply believe it?"],
    sources: ["Reliable sources", "Who do you ask when you don't know something?", "What would make you stop trusting a newspaper?"],
    images: ["Manipulated images", "Do you change your photos before you share them?", "How can a real photo tell a lie?"],
    thinking: ["Critical thinking", "Tell me one fact and one opinion about your city.", "Which of your own beliefs have you never checked?"],
  } },
  { id: "computing", name: "Computing & Technology", short: "Computing", icon: "Cpu", topics: {
    hardware: ["Hardware", "What devices do you have at home?", "Should companies be forced to make things easy to repair?"],
    software: ["Software", "What is the most useful app on your phone?", "Would you choose an open-source program? Why?"],
    os: ["Operating systems", "What phone do you have?", "Why do people defend their favourite system so strongly?"],
    programming: ["Programming", "Would you like to learn to program?", "Explain a simple recipe as if it were a program."],
    networks: ["Networks", "Is your Wi-Fi fast or slow?", "What would stop working in your city without the network?"],
    cloud: ["Cloud computing", "Do you save your photos online?", "What do we lose when everything lives in the cloud?"],
    robotics: ["Robotics", "What would your robot do at home?", "Would you trust a robot with an elderly relative?"],
    emerging: ["Emerging technologies", "What new technology do you like?", "Which new technology is praised too much?"],
    history: ["Computing history", "Who taught you to use a computer?", "Whose work in technology deserves more recognition?"],
  } },
  { id: "creativity", name: "Digital Creativity", short: "Creativity", icon: "Palette", topics: {
    design: ["Graphic design", "What colours do you like together?", "Describe a design that makes your life harder."],
    art: ["Digital art", "Do you like to draw?", "Does it matter how a work of art was made?"],
    video: ["Video production", "What was the last video you made?", "How would you tell your day in thirty seconds of video?"],
    games: ["Game development", "What is your favourite game?", "What can a game teach that a book can't?"],
    "3d": ["3D modelling", "What object would you print in 3D?", "How does a model change the way we discuss a building?"],
    apps: ["Creative applications", "Which app do you use to create something?", "When does inspiration become copying?"],
    storytelling: ["Digital storytelling", "Tell me about your favourite character.", "What story from your family deserves a film?"],
  } },
];
export const categoryById = new Map(CATEGORIES.map((c) => [c.id, c]));
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const MODES = {
  classic: { name: "Classic", size: 10 },
  time: { name: "Against the clock", size: 40, seconds: 60 },
  ladder: { name: "Ladder", size: 30, lives: 3 },
  daily: { name: "Daily challenge", size: 8 },
  mistakes: { name: "Try again", size: 10 },
};

// Harder questions and long streaks are worth more. The browser shows it and the server counts it, with this function.
export const pointsFor = (item, streak) => LEVELS.indexOf(item.cefr) * 5 + 10 + Math.min(Math.max(streak - 1, 0), 5) * 2;
