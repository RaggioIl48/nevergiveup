import { stableShuffle } from "../course/activities.js";
import * as movies from "./movies.js";
import * as music from "./music.js";
import * as games from "./games.js";
import * as memes from "./memes.js";
import * as creators from "./creators.js";
import * as science from "./science.js";
import * as history from "./history.js";
import * as nature from "./nature.js";

// Vocabulary of English Challenge: Digital Culture. Each word is a concept of the course, so the same Daily Review
// that keeps phrasal verbs alive keeps these too.
// [id, term, type, level, definition, Spanish, example, second example]. "{…}" marks the word inside the example.
// Ids are stored with each learner's progress: add new ones, never rename or reuse them.
const list = {
  internet: [
    ["website", "website", "word", "A1", "a group of pages on the internet with one address", "sitio web", "The museum has a {website} with photos.", "Our school {website} shows the exam dates."],
    ["link", "link", "word", "A1", "words or a picture you click to open another page", "enlace", "Click the {link} to see the map.", "She sent me a {link} to the video."],
    ["online", "online", "word", "A1", "connected to the internet, or done on it", "en línea, por internet", "I buy my books {online}.", "Are you {online} now? I want to call you."],
    ["log-in", "log in", "pv", "A2", "to enter your account with your name and password", "iniciar sesión", "Use your email to {log in}.", "I can't {log in} because I forgot my password."],
    ["log-out", "log out", "pv", "A2", "to leave your account when you finish", "cerrar sesión", "Always {log out} when you use a shared computer.", "Click your photo and then {log out}."],
    ["browser", "browser", "word", "A2", "a program you use to open web pages", "navegador", "My {browser} remembers the pages I visit.", "Open the {browser} and type the address."],
    ["search-engine", "search engine", "word", "A2", "a service that finds web pages about the words you type", "buscador", "I typed the question into a {search engine}.", "A {search engine} shows the most useful pages first."],
    ["download", "download", "word", "A2", "to copy a file from the internet to your device", "descargar", "You can {download} the book for free.", "I want to {download} the songs before the trip."],
    ["upload", "upload", "word", "A2", "to send a file from your device to the internet", "subir (un archivo)", "It took an hour to {upload} the video.", "Please {upload} your homework before Friday."],
    ["streaming", "streaming", "word", "B1", "watching or listening online without saving the file first", "transmisión en línea", "{Streaming} a film uses a lot of data.", "Video {streaming} changed how families watch TV."],
    ["attachment", "attachment", "word", "B1", "a file sent together with an email", "archivo adjunto", "The contract is in the {attachment}.", "The email was too big because of the {attachment}."],
    ["bandwidth", "bandwidth", "word", "B2", "how much data a connection can carry at one time", "ancho de banda", "Video calls need more {bandwidth} than emails.", "The office ran out of {bandwidth} when everyone joined the call."],
    ["cookie", "cookie", "word", "B1", "a small file a website saves in your browser to remember you", "cookie", "A {cookie} remembers what is in your shopping basket.", "The site asks before it saves a {cookie}."],
    ["keep-up-with", "keep up with", "pv", "B2", "to learn about changes as fast as they happen", "mantenerse al día con", "It is hard to {keep up with} new apps.", "She reads a newsletter to {keep up with} technology."],
    ["seamless", "seamless", "word", "C1", "working so smoothly that you do not notice the change between parts", "fluido, sin interrupciones", "The move from phone to laptop was {seamless}.", "Good design makes payment feel {seamless}."],
    ["obsolete", "obsolete", "word", "B2", "no longer used because something newer exists", "obsoleto", "Smartphones made many devices {obsolete}.", "The old software is now {obsolete}."],
    ["net-neutrality", "net neutrality", "word", "C1", "the idea that providers must treat all internet traffic the same way", "neutralidad de la red", "{Net neutrality} stops providers from slowing down a rival service.", "Activists defended {net neutrality} in court."],
    ["ubiquitous", "ubiquitous", "word", "C2", "seeming to be everywhere at the same time", "omnipresente", "Screens have become {ubiquitous} in public places.", "Wi-Fi is so {ubiquitous} that we only notice its absence."],
  ],
  cybersecurity: [
    ["password", "password", "word", "A1", "a secret word or group of characters that opens your account", "contraseña", "Never tell your {password} to a friend.", "My {password} has fourteen characters."],
    ["sender", "sender", "word", "A2", "the person or company that sends a message", "remitente", "Check the address of the {sender}.", "I don't know the {sender} of this email."],
    ["phishing", "phishing", "word", "A2", "a trick that uses false messages to steal your information", "suplantación para robar datos (phishing)", "The bank warned its customers about {phishing}.", "That strange email is a {phishing} attempt."],
    ["suspicious", "suspicious", "word", "B1", "making you feel that something is wrong or dishonest", "sospechoso", "The message looks {suspicious} because it asks for money.", "Report any {suspicious} activity in your account."],
    ["verify", "verify", "word", "B1", "to check that something is true or correct", "verificar", "Call the company to {verify} the message.", "The site sent a code to {verify} my phone number."],
    ["scam", "scam", "word", "B1", "a dishonest plan to take people's money", "estafa", "The cheap holiday was a {scam}.", "My uncle lost money in an online {scam}."],
    ["fall-for", "fall for", "pv", "B2", "to believe a trick or a lie", "caer en (un engaño)", "Anyone can {fall for} a good trick when they are tired.", "Don't {fall for} messages that promise easy money."],
    ["malware", "malware", "word", "B1", "software made to damage a device or steal from it", "software malicioso", "The free game was full of {malware}.", "An antivirus looks for {malware} on your computer."],
    ["two-factor", "two-factor authentication", "word", "B1", "a login that asks for a second proof besides your password", "autenticación en dos pasos", "With {two-factor authentication}, a stolen password is not enough.", "Turn on {two-factor authentication} for your email."],
    ["back-up", "back up", "pv", "B1", "to make a second copy of your files in case you lose them", "hacer una copia de seguridad", "I {back up} my photos every Sunday.", "{Back up} your phone before you update it."],
    ["update", "update", "word", "A2", "a newer version of a program that fixes or improves it", "actualización", "The {update} fixes a security problem.", "Install the {update} before you travel."],
    ["breach", "data breach", "collocation", "B2", "a case in which private data is seen or stolen without permission", "filtración de datos", "The {data breach} exposed two million emails.", "After the {data breach}, everyone changed their passwords."],
    ["encryption", "encryption", "word", "B2", "changing data into a code so that only the right person can read it", "cifrado", "{Encryption} protects your messages while they travel.", "Without {encryption}, anyone on the network could read the file."],
    ["ransomware", "ransomware", "word", "B2", "malware that locks your files and asks for money", "programa que secuestra archivos", "The hospital was hit by {ransomware}.", "A good copy of your files is the best answer to {ransomware}."],
    ["vulnerability", "vulnerability", "word", "B2", "a weak point that an attacker can use", "vulnerabilidad", "The team found a {vulnerability} in the app.", "An old system is a {vulnerability}."],
    ["impersonate", "impersonate", "word", "C1", "to pretend to be another person in order to deceive", "hacerse pasar por", "Criminals {impersonate} banks on the phone.", "It is easy to {impersonate} a manager by email."],
    ["tamper-with", "tamper with", "pv", "C1", "to change something secretly in order to damage it or cheat", "manipular, alterar", "Someone tried to {tamper with} the card reader.", "A digital signature shows if people {tamper with} a document."],
    ["mitigate", "mitigate", "word", "C1", "to make a risk or a problem less serious", "mitigar", "Training can {mitigate} the risk of human error.", "Regular copies {mitigate} the damage of an attack."],
    ["circumvent", "circumvent", "word", "C2", "to find a clever way around a rule or a barrier", "eludir, sortear", "Attackers {circumvent} controls by calling the help desk.", "Staff will {circumvent} a security rule that slows them down."],
  ],
  ai: [
    ["robot", "robot", "word", "A1", "a machine that can do jobs by itself", "robot", "The {robot} cleans the floor.", "A {robot} builds cars in this factory."],
    ["chatbot", "chatbot", "word", "A2", "a program that answers your messages in a conversation", "chatbot, asistente de chat", "The {chatbot} answered my question at night.", "I asked the {chatbot} about my order."],
    ["artificial-intelligence", "artificial intelligence", "word", "A2", "computer systems that do tasks that usually need human thinking", "inteligencia artificial", "{Artificial intelligence} helps doctors to read X-rays.", "Many apps use {artificial intelligence}."],
    ["prompt", "prompt", "word", "B1", "the instruction you write for an AI tool", "instrucción para una IA", "A clear {prompt} gives a better answer.", "I changed my {prompt} and got a shorter text."],
    ["training-data", "training data", "collocation", "B1", "the examples a system learns from", "datos de entrenamiento", "The {training data} had only photos of cats.", "If the {training data} is old, the answers are old too."],
    ["generate", "generate", "word", "B1", "to create something new, such as a text or an image", "generar", "The tool can {generate} an image in seconds.", "We used it to {generate} ideas for the party."],
    ["accurate", "accurate", "word", "B1", "correct and exact", "preciso, exacto", "The translation is not always {accurate}.", "We need {accurate} information about the dose."],
    ["hallucination", "hallucination", "word", "B2", "a false answer that an AI gives as if it were true", "alucinación (dato inventado por una IA)", "The quote was a {hallucination}: nobody ever said it.", "A {hallucination} can sound very convincing."],
    ["deepfake", "deepfake", "word", "B2", "a false video, image or voice of a person made with AI", "video o audio falso hecho con IA", "The video of the president was a {deepfake}.", "A {deepfake} of her voice fooled the bank."],
    ["bias", "bias", "word", "B2", "an unfair preference for or against a group", "sesgo", "The hiring tool showed {bias} against women.", "Check the data for {bias} before you use it."],
    ["automation", "automation", "word", "B2", "using machines or software to do work that people did before", "automatización", "{Automation} removes repetitive tasks.", "Workers fear that {automation} will take their jobs."],
    ["machine-learning", "machine learning", "word", "B2", "a method in which a system finds patterns in examples", "aprendizaje automático", "{Machine learning} helps the bank to notice strange payments.", "The spam filter uses {machine learning}."],
    ["rely-on", "rely on", "pv", "B2", "to need or trust somebody or something", "depender de, confiar en", "Don't {rely on} one tool for medical advice.", "Many students {rely on} translation apps."],
    ["accountable", "accountable", "word", "C1", "responsible for your decisions and expected to explain them", "responsable, que rinde cuentas", "Who is {accountable} when an algorithm makes a mistake?", "Companies must be {accountable} for their tools."],
    ["plausible", "plausible", "word", "C1", "seeming likely to be true, even if it is not", "verosímil", "The answer was {plausible} but wrong.", "It invented a {plausible} title for a book that doesn't exist."],
    ["transparency", "transparency", "word", "C1", "being open about how something works or is decided", "transparencia", "Users demand {transparency} about how their data is used.", "Without {transparency}, nobody can question the decision."],
    ["opaque", "opaque", "word", "C2", "difficult or impossible to see into or understand", "opaco, difícil de entender", "The scoring system is completely {opaque}.", "Its reasoning remains {opaque} even to its designers."],
    ["anthropomorphise", "anthropomorphise", "word", "C2", "to treat a thing or an animal as if it were human", "atribuir rasgos humanos a algo", "We {anthropomorphise} chatbots when we thank them.", "It is tempting to {anthropomorphise} a machine that says “I”."],
  ],
  social: [
    ["share", "share", "word", "A1", "to show a post or a photo to other people", "compartir", "I {share} my photos with my family.", "Can you {share} the video with me?"],
    ["follow", "follow", "word", "A1", "to choose to see the posts of a person or a page", "seguir", "I {follow} a cooking page.", "Many people {follow} this singer."],
    ["post", "post", "word", "A1", "a message, photo or video that somebody puts online", "publicación", "Her {post} has two hundred likes.", "I read a funny {post} this morning."],
    ["comment", "comment", "word", "A2", "words you write below a post", "comentario", "Somebody wrote a nice {comment} on my photo.", "Think before you leave a {comment}."],
    ["scroll", "scroll", "word", "A2", "to move up or down on a screen", "desplazarse por la pantalla", "{Scroll} down to read the comments.", "I {scroll} through my phone before I sleep."],
    ["profile", "profile", "word", "A2", "the page with your photo and information on a social network", "perfil", "Her {profile} says she lives in Lima.", "I changed the photo on my {profile}."],
    ["go-viral", "go viral", "collocation", "B1", "to spread very quickly to a huge number of people online", "hacerse viral", "Videos of animals often {go viral}.", "Nobody expected the song to {go viral}."],
    ["algorithm", "algorithm", "word", "B1", "a set of rules a computer follows to decide or solve something", "algoritmo", "The {algorithm} decides which posts you see first.", "If you watch one football video, the {algorithm} shows you ten more."],
    ["influencer", "influencer", "word", "B1", "a person whose posts change what followers buy or think", "influencer", "The {influencer} was paid to wear those shoes.", "An {influencer} with few followers can still have a loyal audience."],
    ["feed", "feed", "word", "B1", "the list of posts you see when you open an app", "muro, sección de publicaciones", "My {feed} is full of recipes.", "She hid the ads in her {feed}."],
    ["screen-time", "screen time", "collocation", "B1", "the number of hours you spend looking at a device", "tiempo de pantalla", "My {screen time} was five hours yesterday.", "We agreed to reduce our {screen time}."],
    ["addictive", "addictive", "word", "B1", "so enjoyable that it is hard to stop", "adictivo", "Short videos are very {addictive}.", "The game is simple but {addictive}."],
    ["sponsored", "sponsored", "word", "B2", "paid for by a company as advertising", "patrocinado", "The review was {sponsored} by the brand.", "A {sponsored} post must say that it is an advert."],
    ["engagement", "engagement", "word", "B2", "how much people react to content by liking, sharing or commenting", "interacción", "Angry posts often get more {engagement}.", "The brand measures {engagement}, not only followers."],
    ["echo-chamber", "echo chamber", "word", "C1", "a place where you only hear opinions like your own", "cámara de eco", "The group became an {echo chamber}.", "Follow people you disagree with to leave your {echo chamber}."],
    ["crack-down-on", "crack down on", "pv", "C1", "to start dealing with bad behaviour much more strictly", "tomar medidas severas contra", "The platform will {crack down on} fake accounts.", "Regulators want to {crack down on} hidden adverts."],
    ["curate", "curate", "word", "C1", "to choose and organise what is shown", "seleccionar y organizar contenido", "People {curate} their lives online and hide the bad days.", "Editors {curate} the best stories every week."],
    ["monetise", "monetise", "word", "C2", "to find a way to earn money from something", "monetizar", "The platform learned to {monetise} attention.", "Creators {monetise} their hobby with adverts."],
    ["outrage", "outrage", "word", "C2", "strong anger and shock shared by many people", "indignación", "The platform profits from {outrage}.", "The decision caused {outrage} online."],
  ],
  citizenship: [
    ["polite", "polite", "word", "A1", "kind and showing respect to other people", "educado, amable", "Be {polite} in your messages.", "She wrote a {polite} answer."],
    ["private", "private", "word", "A1", "only for you or for a few people, not for everybody", "privado", "My address is {private}.", "This is a {private} conversation."],
    ["block", "block", "word", "A2", "to stop a person from contacting you online", "bloquear", "You can {block} people who are rude to you.", "I decided to {block} that account."],
    ["report", "report", "word", "A2", "to tell the platform or an adult about something bad", "denunciar, reportar", "{Report} the message if it is cruel.", "It takes one minute to {report} a false profile."],
    ["cyberbullying", "cyberbullying", "word", "A2", "hurting somebody again and again with messages or posts", "ciberacoso", "{Cyberbullying} can happen at any hour of the day.", "The school has a plan against {cyberbullying}."],
    ["digital-footprint", "digital footprint", "collocation", "B1", "all the information you leave behind when you use the internet", "huella digital", "Old photos are part of your {digital footprint}.", "An employer may look at your {digital footprint}."],
    ["privacy-settings", "privacy settings", "collocation", "B1", "the controls that decide who can see your information", "configuración de privacidad", "Check your {privacy settings} twice a year.", "I changed my {privacy settings} so only friends see my posts."],
    ["consent", "consent", "word", "B2", "permission that a person gives freely", "consentimiento", "Ask for {consent} before you post a photo of a friend.", "Parents must give their {consent}."],
    ["netiquette", "netiquette", "word", "B1", "the rules of good behaviour online", "normas de cortesía en internet", "Writing in capital letters is bad {netiquette}.", "The teacher explained {netiquette} before the first video class."],
    ["anonymous", "anonymous", "word", "B2", "with a name that is not known or not shown", "anónimo", "The comment came from an {anonymous} account.", "The survey is {anonymous}, so be honest."],
    ["stand-up-for", "stand up for", "pv", "B2", "to defend a person or an idea", "defender", "{Stand up for} a classmate who is attacked online.", "She used her page to {stand up for} her rights."],
    ["bystander", "bystander", "word", "B2", "a person who sees something happen but does not take part", "testigo que no interviene", "A {bystander} can help with one kind message.", "Don't be a silent {bystander} in the group chat."],
    ["opt-out", "opt out", "pv", "B2", "to choose not to take part in something", "optar por no participar", "You can {opt out} of the mailing list.", "Users may {opt out} at any time."],
    ["raise-awareness", "raise awareness", "collocation", "B2", "to help more people know about a problem", "concientizar", "The campaign will {raise awareness} of online abuse.", "They made a short film to {raise awareness}."],
    ["inclusive", "inclusive", "word", "B2", "open to all kinds of people", "inclusivo", "Captions make a video more {inclusive}.", "We want an {inclusive} online community."],
    ["accessibility", "accessibility", "word", "B2", "how easily people with disabilities can use something", "accesibilidad", "Good {accessibility} helps everybody, not only blind users.", "The team tested the {accessibility} of the form."],
    ["surveillance", "surveillance", "word", "C1", "watching people closely, often to control them", "vigilancia", "Cameras with face recognition increase {surveillance}.", "Workers complained about constant {surveillance}."],
    ["erode", "erode", "word", "C1", "to weaken something slowly", "erosionar, debilitar poco a poco", "Small lies {erode} trust.", "Constant tracking can {erode} our sense of privacy."],
    ["infringe-on", "infringe on", "pv", "C2", "to limit somebody's rights or freedom", "vulnerar, invadir (un derecho)", "The rule may {infringe on} freedom of speech.", "Tracking should not {infringe on} employees' private lives."],
  ],
  media: [
    ["news", "news", "word", "A1", "information about things that happened recently", "noticias", "I read the {news} in the morning.", "This {news} is not true."],
    ["true", "true", "word", "A1", "correct, not false", "verdadero", "Is this story {true}?", "Not everything online is {true}."],
    ["fake", "fake", "word", "A2", "not real, but made to look real", "falso", "The photo is {fake}.", "They created a {fake} account with her name."],
    ["source", "source", "word", "A2", "the place or person that information comes from", "fuente", "What is the {source} of this story?", "A good article names its {source}."],
    ["headline", "headline", "word", "B1", "the title of a news story", "titular", "Don't share a story after reading only the {headline}.", "The {headline} was more dramatic than the article."],
    ["reliable", "reliable", "word", "B1", "that you can trust", "confiable", "Is this website {reliable}?", "We need a {reliable} source for the numbers."],
    ["misinformation", "misinformation", "word", "B2", "false information shared by people who believe it", "información falsa difundida sin mala intención", "My aunt shared {misinformation} because she wanted to help.", "{Misinformation} spreads fast during a storm."],
    ["disinformation", "disinformation", "word", "B2", "false information spread on purpose to deceive", "desinformación deliberada", "The campaign paid people to write {disinformation}.", "{Disinformation} often uses real photos with a false story."],
    ["fact-check", "fact-check", "word", "B1", "to find out if what somebody says is true", "verificar datos", "Journalists {fact-check} the politician's speech.", "I always {fact-check} surprising numbers."],
    ["clickbait", "clickbait", "word", "B1", "exciting titles written only to make you click", "titulares engañosos para conseguir clics", "“You won't believe this” is typical {clickbait}.", "The site earns money with {clickbait}."],
    ["evidence", "evidence", "word", "B1", "facts that show something is true", "pruebas, evidencia", "There is no {evidence} for that claim.", "The report gives clear {evidence}."],
    ["out-of-context", "out of context", "expression", "B2", "without the information that explains its real meaning", "fuera de contexto", "Her words were taken {out of context}.", "A real photo used {out of context} can deceive."],
    ["debunk", "debunk", "word", "C1", "to prove that an idea or a story is false", "desmentir, desmontar", "Scientists {debunk} health myths every week.", "It takes more time to {debunk} a lie than to invent it."],
    ["credibility", "credibility", "word", "C1", "the quality of being believed and trusted", "credibilidad", "The newspaper lost its {credibility} after the mistake.", "Naming your sources gives you {credibility}."],
    ["misleading", "misleading", "word", "B2", "giving the wrong idea, even if some facts are true", "engañoso", "The graph is {misleading} because it doesn't start at zero.", "It is a {misleading} title."],
    ["jump-to-conclusions", "jump to conclusions", "expression", "B2", "to decide something is true before you know all the facts", "sacar conclusiones apresuradas", "Don't {jump to conclusions} after one video.", "People {jump to conclusions} when they are angry."],
    ["scrutinise", "scrutinise", "word", "C1", "to examine something very carefully", "examinar a fondo", "Editors {scrutinise} every number in the report.", "We should {scrutinise} claims we want to believe."],
    ["fabricate", "fabricate", "word", "C1", "to invent something false in order to deceive", "inventar, fabricar (una mentira)", "The writer admitted that he used to {fabricate} interviews.", "It is easy to {fabricate} a screenshot."],
    ["conflate", "conflate", "word", "C2", "to treat two different things as if they were the same", "confundir, mezclar como si fueran lo mismo", "Headlines often {conflate} risk and certainty.", "Don't {conflate} popularity with truth."],
    ["cherry-pick", "cherry-pick", "word", "C2", "to choose only the facts that support your idea", "elegir solo los datos que convienen", "Both sides {cherry-pick} the statistics they like.", "If you {cherry-pick} the dates, any trend looks real."],
  ],
  computing: [
    ["keyboard", "keyboard", "word", "A1", "the part of a computer with letters that you press", "teclado", "I type on the {keyboard}.", "My {keyboard} doesn't have the letter ñ."],
    ["screen", "screen", "word", "A1", "the part of a device where you see pictures and words", "pantalla", "The {screen} of my phone is broken.", "Look at the {screen}, please."],
    ["battery", "battery", "word", "A1", "the part that gives power to a device without a cable", "batería", "My {battery} is at ten percent.", "The {battery} lasts all day."],
    ["device", "device", "word", "A2", "a machine made for a purpose, such as a phone or a tablet", "dispositivo", "You can use the app on any {device}.", "Turn off your {device} during the exam."],
    ["app", "app", "word", "A1", "a program for your phone or tablet", "aplicación", "I use an {app} to learn English.", "This {app} tells me when the bus comes."],
    ["shut-down", "shut down", "pv", "A2", "to turn off a computer in the correct way", "apagar (el equipo)", "{Shut down} the computer before you leave.", "My laptop takes a minute to {shut down}."],
    ["plug-in", "plug in", "pv", "A2", "to connect a device to electricity or to another device", "enchufar, conectar", "{Plug in} the charger next to the bed.", "Did you {plug in} the printer?"],
    ["hardware", "hardware", "word", "B1", "the parts of a computer you can touch", "componentes físicos (hardware)", "The {hardware} is new, but the programs are old.", "A technician changed the damaged {hardware}."],
    ["software", "software", "word", "B1", "the programs that tell a computer what to do", "programas (software)", "The company sells {software} for schools.", "Good {software} can make an old laptop useful."],
    ["operating-system", "operating system", "word", "B1", "the main program that controls a device and runs the others", "sistema operativo", "Android is an {operating system}.", "The {operating system} needs an update."],
    ["storage", "storage", "word", "B1", "the space for keeping files on a device or online", "almacenamiento", "My phone has no {storage} left for photos.", "The school pays for extra {storage}."],
    ["cloud", "the cloud", "word", "B1", "computers on the internet that keep your files and run programs", "la nube", "My photos are in {the cloud}.", "With {the cloud}, I can open my work on any computer."],
    ["code", "code", "word", "B1", "instructions written in a programming language", "código", "She writes {code} for video games.", "One wrong letter in the {code} stopped the app."],
    ["bug", "bug", "word", "B1", "a mistake in a program", "error de programación", "A {bug} closes the app every time I open it.", "The programmer found the {bug} after three hours."],
    ["sort-out", "sort out", "pv", "B2", "to solve a problem or put things in order", "resolver, arreglar", "The technician will {sort out} the network problem.", "We need to {sort out} these files."],
    ["sensor", "sensor", "word", "B2", "a part that notices light, heat, movement or other changes", "sensor", "A {sensor} turns on the light when you enter.", "The robot has a {sensor} to avoid walls."],
    ["scalable", "scalable", "word", "C1", "able to grow without working worse", "escalable", "The cheap design was not {scalable}.", "Cloud services offer {scalable} storage."],
    ["open-source", "open-source", "word", "B2", "with code that anyone can read, use and improve", "de código abierto", "Linux is an {open-source} project.", "Our team uses {open-source} tools."],
    ["legacy", "legacy system", "collocation", "C1", "old technology that an organisation still depends on", "sistema heredado", "The bank still runs on a {legacy system}.", "Replacing a {legacy system} is slow and risky."],
    ["trade-off", "trade-off", "word", "C1", "a balance in which you lose one thing to get another", "equilibrio en el que se gana algo y se pierde algo", "There is a {trade-off} between speed and battery life.", "Every design is a {trade-off}."],
    ["redundancy", "redundancy", "word", "C2", "extra parts that keep a system working if one fails", "redundancia", "The network has enough {redundancy} to survive a broken cable.", "{Redundancy} costs money until the day you need it."],
  ],
  creativity: [
    ["draw", "draw", "word", "A1", "to make a picture with a pencil, a pen or a screen", "dibujar", "I {draw} on my tablet.", "Children love to {draw} animals."],
    ["colour", "colour", "word", "A1", "red, blue and green are examples of this", "color", "My favourite {colour} is green.", "Choose one {colour} for the title."],
    ["photo", "photo", "word", "A1", "a picture you take with a camera", "foto", "This {photo} is very dark.", "Can you take a {photo} of us?"],
    ["edit", "edit", "word", "A2", "to change a text, a photo or a video to make it better", "editar", "I {edit} my videos on my phone.", "You can {edit} the text before you publish it."],
    ["character", "character", "word", "A2", "a person or an animal in a story or a game", "personaje", "The main {character} is a brave girl.", "You can choose your {character} in the game."],
    ["layer", "layer", "word", "B1", "one level of an image that you can change without touching the rest", "capa", "Put the text on a new {layer}.", "Hide the {layer} to see the photo below."],
    ["layout", "layout", "word", "B1", "the way text and images are placed on a page", "diseño, disposición en la página", "The {layout} is simple and clear.", "Change the {layout} for small screens."],
    ["font", "font", "word", "B1", "the style of the letters in a text", "tipo de letra", "Choose a {font} that is easy to read.", "This {font} looks too serious for a party."],
    ["animation", "animation", "word", "B1", "moving images made from many drawings or models", "animación", "The {animation} lasts ten seconds.", "She studies {animation} because she loves cartoons."],
    ["script", "script", "word", "B1", "the written words and actions of a film or a video", "guion", "Write the {script} before you record.", "The {script} has only two characters."],
    ["come-up-with-idea", "come up with an idea", "collocation", "B1", "to think of something new", "tener una idea", "We need to {come up with an idea} for the poster.", "It took her a week to {come up with an idea}."],
    ["copyright", "copyright", "word", "B2", "the legal right to control the use of something you created", "derechos de autor", "The song is protected by {copyright}.", "Respect {copyright} when you use a photo."],
    ["royalty-free", "royalty-free", "word", "B2", "that you can use without paying each time", "libre de regalías", "The site offers {royalty-free} music.", "Use {royalty-free} images in your presentation."],
    ["prototype", "prototype", "word", "B2", "a first simple version made to test an idea", "prototipo", "Build a paper {prototype} before you write code.", "Players tested the {prototype} for a week."],
    ["frame", "frame rate", "collocation", "B2", "how many images per second a video or a game shows", "velocidad de fotogramas", "A low {frame rate} makes the game feel slow.", "Most films use a {frame rate} of twenty-four."],
    ["render", "render", "word", "B2", "to make the final image or video from a digital model", "generar la imagen final (renderizar)", "It took all night to {render} the scene.", "The computer needs time to {render} the shadows."],
    ["resolution", "resolution", "word", "B2", "how much detail an image can show", "resolución", "Print the poster from a file with high {resolution}.", "The {resolution} is too low for a big screen."],
    ["immersive", "immersive", "word", "C1", "making you feel completely inside an experience", "inmersivo", "Sound makes the game more {immersive}.", "Visitors enjoyed an {immersive} exhibition."],
    ["iterate", "iterate", "word", "C1", "to improve something by repeating small cycles of change and test", "iterar, mejorar por ciclos", "Good designers {iterate} quickly.", "We {iterate} on the design after each test."],
    ["derivative", "derivative", "word", "C2", "copied from something else and not original", "poco original, derivado", "Critics called the game {derivative}.", "The style feels {derivative} of older films."],
    ["juxtapose", "juxtapose", "word", "C2", "to put two different things together to show a contrast", "yuxtaponer", "The posters {juxtapose} luxury and poverty.", "The editor likes to {juxtapose} old and new images."],
  ],
};

// The pop world keeps its words next to its questions.
const POP = { movies, music, games, memes, creators, science, history, nature };
for (const [id, own] of Object.entries(POP)) list[id] = own.words;

export const digitalWords = Object.entries(list).flatMap(([category, rows]) =>
  rows.map(([id, term, type, level, def, es, ...ex]) => ({ id: `dw.${id}`, key: id, category, term, type, level, def, es, ex })));
export const wordByKey = new Map(digitalWords.map((w) => [w.key, w]));

const plain = (s) => s.replace(/[{}]/g, "");
const marked = (s) => s.match(/\{([^}]*)\}/)[1];
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const near = (w) => stableShuffle(digitalWords.filter((x) => x !== w && x.category === w.category), w.id)
  .sort((a, b) => Math.abs(LEVELS.indexOf(a.level) - LEVELS.indexOf(w.level)) - Math.abs(LEVELS.indexOf(b.level) - LEVELS.indexOf(w.level))).slice(0, 3);
const clue = (text) => text.split(" ").map((p) => `${p[0]}${"_".repeat(Math.max(1, p.length - 1))}`).join(" ");
const choice = (w, q, right, others, why) => { const options = stableShuffle([right, ...others], `${w.id}${q}`); return { kind: "choice", q, options, a: options.indexOf(right), why }; };

const ASK = {
  internet: "Write two or three sentences about what you do on the internet.",
  cybersecurity: "Write two or three sentences about how you protect yourself online, or about a danger you know.",
  ai: "Write two or three sentences about artificial intelligence in your life.",
  social: "Write two or three sentences about social media: your habits or somebody else's.",
  citizenship: "Write two or three sentences about how people should treat each other online.",
  media: "Write two or three sentences about a piece of news, true or false, that you saw.",
  computing: "Write two or three sentences about a device or a program that you use.",
  creativity: "Write two or three sentences about something you made, or would like to make, with a computer or a phone.",
};

for (const [id, own] of Object.entries(POP)) ASK[id] = own.ask;

// Review activities. The typed ones show the first letters, because several words could fit a sentence.
function activitiesOf(w) {
  const why = `${w.term}: ${w.def}. In Spanish: ${w.es}.`;
  const gap = (s) => ({ kind: "type", q: `${s.replace(/\{[^}]*\}/, "______")}  (${clue(marked(s))})`, a: [marked(s)], why, hints: [`In Spanish: ${w.es}.`] });
  return [
    { key: "meaning", rung: "recognise", ctx: w.category, ...choice(w, `What does “${w.term}” mean?`, w.def, near(w).map((x) => x.def), why) },
    { key: "which", rung: "understand", ctx: w.category, ...choice(w, `Which word or phrase means “${w.def}”?`, w.term, near(w).map((x) => x.term), why) },
    { key: "gap", rung: "recall", ctx: w.category, ...gap(w.ex[0]) },
    { key: "spanish", rung: "recall", ctx: "translation", kind: "type", q: `In English: “${w.es}”  (${clue(w.term)})`, a: [w.term], why, hints: [`It means: ${w.def}.`] },
    { key: "use", rung: "apply", ctx: `${w.category}-use`, ...gap(w.ex[1]) },
    { key: "produce", rung: "produce", ctx: "personal", skill: "production", kind: "produce", q: ASK[w.category], target: w.term, model: w.ex.map(plain).join(" "), why: "" },
  ].map(({ key, ...a }) => ({ id: `${w.id}#${key}`, concept: w.id, skill: "vocabulary", ...a }));
}
export const digitalItems = digitalWords.flatMap(activitiesOf);
export const digitalConcepts = digitalWords.map((w) => ({ id: w.id, type: w.type, term: w.term, def: w.def, es: w.es, level: w.level, entry: w.id, digital: true }));
// The same shape as the cards of the course, for the library and for checking sentences.
export const digitalCards = digitalWords.map((w) => ({ id: w.id, entry: w.id, term: w.term, type: w.type, level: w.level, def: w.def, es: w.es, digital: true, ex: w.ex.map((s) => [w.category, s]) }));
export const wordCard = (w) => ({ id: w.id, term: w.term, type: w.type, level: w.level, def: w.def, es: w.es, example: plain(w.ex[0]) });
