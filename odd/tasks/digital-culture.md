# UPWORD 2.0, second stage: Digital Culture and speaking calibration

Objective: turn English Challenge into a game about digital culture and make basic grammar count in the Speaking Coach level.
Branch: `feat/digital-culture` from `main` (PR #1 of `feat/upword-2` is already merged). Delivery: work-unit commits, no push, PR, merge or deploy without permission.
Tests: `npm test` (node --test). Build: `npx vite build`.

## Specs

- **S1 Speaking rule.** The evaluation instructions contain literally: "Do not assign B1 or higher if the response contains frequent, systematic errors in basic A1/A2 grammar (such as third-person singular -s omissions, basic pluralization errors like 'many person', or missing future auxiliaries 'will'), regardless of how well the ideas are organized." "Esta regla debe tener efecto real sobre la asignación del nivel, no quedar simplemente escrita en el prompt."
- **S2 Proportion.** Tell apart occasional mistakes, repeated mistakes, frequent systematic errors and persistent elementary grammar problems. One slip never blocks B1. Never penalise accent, valid varieties, pauses, self-corrections or plain but correct phrasing.
- **S3 Coherence.** The five dimensions stay. Vocabulary and organisation cannot make up for systematic elementary errors, and the scores shown agree with the final level.
- **S4 Evidence.** Each important error shows the fragment, the correction, the explanation, the rule and an exercise, only from what was said. A short or unreliable transcript says so.
- **S5 Speaking cases.** A (third person) no B1+, B (occasional) no cap, C (plurals) no B1+, D (future) no B1+, E (functional) B1 possible, F (too short) lack of evidence.
- **S6 Digital Culture.** Eight categories: Internet & Digital Life, Cybersecurity, Artificial Intelligence, Social Media, Digital Citizenship, Media Literacy, Computing & Technology, Digital Creativity. "No quiero otro banco de preguntas de gramática."
- **S7 Bank.** At least 600 original, validated questions in ten formats, with id, category, CEFR level, difficulty (separate from language level), answer, explanation, vocabulary, tags and a source when the fact may change.
- **S8 After each answer.** Result, explanation in English, Spanish support, new vocabulary with an example, a follow-up question. Words can join the existing Daily Review.
- **S9 Mechanics.** The three modes, random category, progressive difficulty, timed rounds, streaks, scores, category stats, mistake history, daily challenge, retry of missed questions, level progress. Ready for friends later, no multiplayer now.
- **S10 Restrictions.** "No reconstruir Upword. No eliminar las funcionalidades actuales. No romper Speaking Coach ni Writing Coach. No modificar innecesariamente el sistema de autenticación. No perder datos de usuarios. No alterar las copias de seguridad. No exponer claves de IA. No introducir dependencias innecesarias. No generar contenido masivo sin validación. Mantener compatibilidad con producción."
- **S11 Animation.** "la animación del lobo y el pinguino se ve cortada, no está bien posicionada": the two mascots are seen in full in every place, also while they move.
- **S12 Level test.** "se debe mejorar bastante el examen del diagnotisco, quisiera que fuera tipo toefl y tener esa referencia para dar el nivel". Assumptions: the current TOEFL iBT (since 21 January 2026) is the reference: four sections, its kinds of task, its 1-6 scale and ETS's own CEFR equivalence. Own questions, marked on the server, no answers sent to the browser. It can be paused between parts. The old 20-question check stays as "Quick check". The screens say that it is an estimate, not connected with ETS.

## Tasks

- [x] T1 Speaking calibration (S1-S5) · inline · 7201156
- [x] T2 Challenge engine, vocabulary and stored data (S6-S10) · inline · ecbbad2
- [x] T3 Question bank and its validation (S6, S7) · inline · ecbbad2 (624 questions; structure and facts checked, no independent reading for ambiguity yet)
- [x] T4 Screens and Daily Review (S8, S9) · inline · 8217f67, 9532552 (view tests; home, timed round, result, missed list and library seen in the browser)
- [x] T7 Mascots not cut (S11) · inline · 9532552 (measured through the whole animation at 375px)
- [x] T8 Level test (S12) · inline · 53af99c (engine, routes and view tests; the nine parts done in the browser with simulated voice and microphone), library card
- [x] T5 Independent check (S1-S12): new stored tables are high-risk item 1 · delegated · 4 blockers found, fixed in b1357d9 and 9212937, and confirmed closed
- [x] T6 Documentation and close · inline · 7560ae4 and the last commit of the branch

## Log

### L1 Original request, 2026-12-11 (verbatim)

UPWORD 2.0 — SEGUNDA ETAPA
ENGLISH CHALLENGE: DIGITAL CULTURE + SPEAKING COACH: CEFR CALIBRATION
Proyecto: Upword
Rama de trabajo: feat/upword-2 (verificar el estado real antes de modificar).
Prioridad: experiencia educativa, calidad de evaluación y aprendizaje real.
Objetivo: mejorar dos componentes fundamentales sin introducir regresiones en el trabajo ya realizado.
1. PRIMERO: AUDITORÍA DEL ESTADO ACTUAL
Antes de programar:

* Lee `docs/UPWORD-2.0.md`.
* Inspecciona la implementación actual de English Challenge.
* Revisa sus tres modos de juego y las diez categorías existentes.
* Identifica cómo se almacenan, clasifican y seleccionan las preguntas.
* Revisa Speaking Coach, sus cinco dimensiones de evaluación y su rúbrica CEFR.
* Inspecciona los prompts enviados al proveedor de IA.
* Revisa los tests existentes y los datos de progreso de los usuarios.

No reconstruyas funcionalidades que ya existen.
No reemplaces la arquitectura actual por otra.
Conserva las funcionalidades, el progreso, las cuentas y los datos existentes.
No hagas merge ni publiques cambios sin autorización.
2. ENGLISH CHALLENGE: TRANSFORMACIÓN EN UN JUEGO DE CULTURA DIGITAL
Quiero que English Challenge se convierta en un juego inspirado en Preguntados.
Su temática principal será DIGITAL CULTURE.
La idea es que los estudiantes aprendan inglés mientras responden preguntas interesantes sobre el mundo digital.
No quiero otro banco de preguntas de gramática.
Quiero que cada partida sea una experiencia de entretenimiento, conocimiento y aprendizaje del idioma.
Categorías propuestas
Construye un sistema de categorías como el siguiente:
1. Internet & Digital Life

* Historia de Internet.
* Cómo funciona la Web.
* Navegadores y buscadores.
* Servicios digitales.
* Comunicación online.
* Evolución de la tecnología.

2. Cybersecurity

* Password security.
* Phishing.
* Malware.
* Two-factor authentication.
* Online scams.
* Data protection.
* Safe browsing.

3. Artificial Intelligence

* Qué es la inteligencia artificial.
* Machine learning.
* Generative AI.
* Chatbots.
* AI hallucinations.
* Deepfakes.
* Uso responsable de la IA.
* Ventajas y riesgos de la automatización.

4. Social Media

* Redes sociales.
* Algoritmos.
* Influencers.
* Viral content.
* Online communities.
* Social media addiction.
* Comunicación digital.

5. Digital Citizenship

* Digital footprint.
* Cyberbullying.
* Digital identity.
* Online respect.
* Privacy.
* Digital rights and responsibilities.
* Netiquette.

6. Media Literacy

* Fake news.
* Misinformation.
* Disinformation.
* Fact-checking.
* Reliable sources.
* Manipulated images.
* Critical thinking.

7. Computing & Technology

* Hardware.
* Software.
* Operating systems.
* Programming.
* Computer networks.
* Cloud computing.
* Robotics.
* Emerging technologies.

8. Digital Creativity

* Graphic design.
* Digital art.
* Video production.
* Game development.
* 3D modeling.
* Creative applications.
* Digital storytelling.

Puedes reorganizar las categorías actuales si resulta necesario, pero conserva una identidad clara y coherente.
3. IDIOMA Y PROGRESIÓN EDUCATIVA
El juego debe servir para aprender inglés.
Las preguntas deben estar redactadas principalmente en inglés.
Sin embargo, la dificultad lingüística debe adaptarse al nivel del estudiante.
Implementa progresión:

* A1–A2: preguntas cortas, vocabulario sencillo y conceptos digitales básicos.
* B1: preguntas con situaciones, explicaciones y vocabulario intermedio.
* B2: preguntas que exijan interpretación, razonamiento y comprensión de textos más complejos.
* C1–C2: preguntas que involucren análisis crítico, conceptos técnicos y matices lingüísticos.

No confundas dificultad del conocimiento con dificultad del idioma.
Un estudiante A2 puede responder una pregunta interesante sobre privacidad digital si está redactada con inglés apropiado para su nivel.
4. CALIDAD Y VARIEDAD DE LAS PREGUNTAS
Quiero una biblioteca amplia y progresiva.
Como objetivo inicial, diseña un banco de al menos 600 preguntas originales y validadas, distribuidas entre las categorías y niveles.
No generes preguntas repetitivas para alcanzar una cifra.
Incluye diferentes formatos:

* Multiple choice.
* True or false.
* Complete the sentence.
* Match the concept.
* Identify the problem.
* Choose the safest action.
* Scenario-based questions.
* Short reading comprehension.
* Vocabulary in context.
* Critical thinking.

Ejemplo:
Question:
Someone sends you an email asking you to verify your bank password through an unfamiliar link. What should you do?
A. Click the link immediately.
B. Share your password.
C. Verify the sender and report the suspicious email.
D. Forward the email to your friends.
Correct answer: C.
Explanation: This could be a phishing attempt. Never share your password through suspicious links.
Vocabulary:

* Phishing.
* Suspicious.
* Verify.
* Password.
* Sender.

Follow-up: Explain why phishing is dangerous.
Cada pregunta debe tener:

* Identificador único.
* Categoría.
* Nivel CEFR.
* Dificultad.
* Respuesta correcta.
* Explicación educativa.
* Vocabulario relevante.
* Etiquetas temáticas.
* Fuente o referencia verificable cuando se trate de información factual susceptible de cambiar.

Evita preguntas ambiguas, respuestas discutibles y contenido tecnológico desactualizado.
5. APRENDIZAJE DESPUÉS DE CADA RESPUESTA
Esta parte es obligatoria.
No quiero que English Challenge se limite a mostrar si una respuesta es correcta o incorrecta.
Después de responder, debe aparecer:

1. Resultado.
2. Explicación en inglés.
3. Apoyo en español cuando resulte necesario.
4. Vocabulario nuevo.
5. Ejemplo de uso de las palabras aprendidas.
6. Una pregunta complementaria cuando corresponda.

Las respuestas incorrectas deben convertirse en oportunidades de aprendizaje.
Integra las palabras y conceptos importantes con el sistema de vocabulario y Daily Review.
Si aparece un phrasal verb, una collocation o una expresión relevante, debe poder incorporarse al sistema de aprendizaje existente.
6. MECÁNICAS DE JUEGO
Aprovecha los tres modos actuales, pero mejora la experiencia.
Quiero:

* Partidas individuales.
* Preguntas aleatorias por categoría.
* Dificultad progresiva.
* Rondas contrarreloj.
* Rachas.
* Puntuaciones.
* Estadísticas por categoría.
* Historial de errores.
* Retos diarios.
* Repetición de preguntas falladas.
* Progresión por niveles.

La interfaz debe recordar a un juego de preguntas moderno, divertido y competitivo.
Prepara una arquitectura que permita incorporar partidas entre amigos en el futuro, sin implementar multijugador si eso compromete esta entrega.
7. SPEAKING COACH: CALIBRACIÓN DE LA RÚBRICA CEFR
Esta es una corrección pedagógica fundamental.
Quiero revisar la manera en que Speaking Coach asigna niveles CEFR.
Actualmente existe el riesgo de que la IA valore demasiado la organización de las ideas, la longitud de las respuestas o la capacidad de comunicar un mensaje, ignorando errores gramaticales básicos.
Esto debe corregirse.
REGLA OBLIGATORIA DE CALIBRACIÓN
Incorpora literalmente este criterio en las instrucciones de evaluación:
"Do not assign B1 or higher if the response contains frequent, systematic errors in basic A1/A2 grammar (such as third-person singular -s omissions, basic pluralization errors like 'many person', or missing future auxiliaries 'will'), regardless of how well the ideas are organized."
Esta regla debe tener efecto real sobre la asignación del nivel, no quedar simplemente escrita en el prompt.
Qué significa en la práctica
Un estudiante puede:

* Tener buenas ideas.
* Organizar correctamente un discurso.
* Utilizar conectores.
* Hablar durante varios minutos.
* Explicar situaciones complejas.

Pero si comete errores frecuentes y sistemáticos en estructuras gramaticales elementales, no debe recibir automáticamente un B1 o superior.
Ejemplos:
Incorrect:

* She work every day.
* Many person think that...
* Tomorrow I go to the university.
* He don't understand.
* She have two brothers.

Correct:

* She works every day.
* Many people think that...
* Tomorrow I will go to the university.
* He doesn't understand.
* She has two brothers.

Estos errores deben ser identificados y considerados en la evaluación.
IMPORTANTE: NO SOBRECORREGIR
No quiero que un único error ocasional impida alcanzar B1.
Diferencia claramente:

* Occasional mistakes.
* Repeated mistakes.
* Frequent systematic errors.
* Persistent elementary grammar problems.

La restricción debe aplicarse cuando existe evidencia suficiente de errores frecuentes y sistemáticos.
No penalices automáticamente:

* Acento extranjero.
* Diferencias válidas entre variedades del inglés.
* Pausas naturales.
* Autocorrecciones.
* Una expresión poco elegante pero gramaticalmente correcta.

Tampoco confundas vocabulario avanzado con dominio gramatical.
8. REVISIÓN DE LAS CINCO DIMENSIONES CEFR
Inspecciona las cinco dimensiones actuales y conserva su estructura.
Asegúrate de que la evaluación considere:

* Fluidez.
* Gramática.
* Vocabulario.
* Pronunciación.
* Comprensión y capacidad comunicativa.

La gramática básica debe tener suficiente peso para evitar niveles inflados.
No permitas que una puntuación alta en organización o vocabulario compense completamente errores elementales sistemáticos.
La evaluación debe ser coherente con los descriptores CEFR.
No conviertas la regla en una prohibición indiscriminada: B1 debe seguir siendo alcanzable cuando el estudiante demuestra un control funcional de las estructuras básicas, aunque todavía cometa errores.
9. EVIDENCIA Y EXPLICACIONES
Quiero que Speaking Coach justifique sus evaluaciones.
Cuando detecte un error importante debe mostrar:

* Fragmento original del estudiante.
* Corrección.
* Explicación.
* Regla gramatical.
* Ejercicio recomendado.

Ejemplo:
Student:
"She work in a hospital."
Correction:
"She works in a hospital."
Explanation:
"In the present simple, we add -s to most verbs when the subject is he, she or it."
La evaluación debe basarse en lo que realmente dijo el estudiante.
No inventes errores ni atribuyas frases que no aparecen en la transcripción.
Si la transcripción es insuficiente o poco fiable, reconoce esa limitación y evita emitir conclusiones categóricas.
10. TESTS Y VALIDACIÓN
Amplía los tests automatizados.
Para English Challenge:

* Verificar las categorías.
* Verificar distribución de niveles.
* Detectar preguntas duplicadas.
* Detectar respuestas ambiguas.
* Verificar que todas las preguntas tengan explicación.
* Comprobar integración con Daily Review.
* Comprobar estadísticas y persistencia.
* Comprobar que no se pierda el progreso anterior.

Para Speaking Coach, crea casos específicos:
Caso A: respuesta organizada, vocabulario amplio y errores frecuentes de tercera persona singular. No debe recibir B1 o superior.
Caso B: respuesta organizada y algunos errores ocasionales. No debe activarse automáticamente la restricción.
Caso C: errores sistemáticos de pluralización. No debe recibir B1 o superior.
Caso D: errores frecuentes con auxiliares de futuro. No debe recibir B1 o superior.
Caso E: gramática básica funcional, algunos errores no sistemáticos y comunicación independiente. B1 debe seguir siendo posible.
Caso F: respuesta demasiado corta para evaluar determinadas dimensiones. El sistema debe reconocer la falta de evidencia.
Comprueba que el nivel final y las puntuaciones individuales sean coherentes.
11. RESTRICCIONES TÉCNICAS

* No reconstruir Upword.
* No eliminar las funcionalidades actuales.
* No romper Speaking Coach ni Writing Coach.
* No modificar innecesariamente el sistema de autenticación.
* No perder datos de usuarios.
* No alterar las copias de seguridad.
* No exponer claves de IA.
* No introducir dependencias innecesarias.
* No generar contenido masivo sin validación.
* Mantener compatibilidad con producción.

Revisa especialmente las migraciones y el comportamiento de la base de datos en Render.
12. ENTREGA
Quiero una entrega funcional, no solamente una propuesta.
Al terminar:

1. Presenta los cambios realizados.
2. Explica cómo funciona el nuevo English Challenge.
3. Indica cuántas preguntas reales y validadas se incorporaron.
4. Muestra la distribución por categorías y niveles.
5. Explica los cambios en Speaking Coach.
6. Presenta ejemplos de las nuevas evaluaciones.
7. Ejecuta todos los tests.
8. Ejecuta el build.
9. Comprueba que las funcionalidades anteriores siguen funcionando.
10. Documenta las limitaciones pendientes.

No afirmes que Speaking Coach está calibrado únicamente porque modificaste su prompt: demuestra que supera los casos de prueba.
No afirmes que English Challenge está completo únicamente porque existe un banco grande de preguntas: verifica su calidad y su integración educativa.
RESULTADO ESPERADO:
English Challenge debe convertirse en un juego de cultura digital que permita aprender inglés mientras se aprende sobre tecnología, Internet y ciudadanía digital.
Speaking Coach debe convertirse en un evaluador CEFR más riguroso, coherente y confiable, que valore el dominio real del idioma y no solamente la capacidad de organizar ideas.
Ambos módulos deben integrarse con el sistema de aprendizaje, vocabulario, progreso y repetición espaciada de Upword.

### L2 Audit

- The final speaking level was the median of five dimensions with no count of basic errors, so one weak dimension out of five could not lower it. That is the inflation described in the request.
- The earlier Challenge questions come from the lessons (grammar, vocabulary). They stay playable as "English skills", with their old statistics.

### L3 Request, 2026-12-11 (verbatim)

> si puedes continuar con la tarea, pero, ademá,s quiero que tengas en cuenta la animación del lobo y el pinguino se ve cortada, no está bien posicionada.
>
> otra cosa que se debe mejorar y necesito urgente, es que se debe mejorar bastante el examen del diagnotisco, quisiera que fuera tipo toefl y tener esa referencia para dar el nivel. Ahora continua con las demas tareas

### L4 Level test decisions

- Scale and CEFR equivalence read on ets.org on 2026-12-11 (compare-scores, understand-scores). ETS does not publish there the exact number of items or minutes per task, so ours are our own and the app does not present them as ETS data.
- The existing exam bank was not reused: its right option is the longest in 74% of the questions, so it can be guessed.
- Simulated learners: the estimate is within 0.75 of the true score in 97-100% of cases, with a bias between -0.17 and +0.09. This checks the arithmetic, not the difficulty of the questions with real people.

### L5 Independent check, 2026-12-11

- Blockers: correct plans ("tomorrow I have an exam") and shared subjects ("my cousin Ana and my brother live") counted as basic errors and could lower a B2 speaker to A2; two sentences to build had another correct order; one gap had two right options. All fixed with tests that failed first; the recheck confirmed it.
- Also changed: unread writing or speaking stops at 4.5, an almost empty test sets no level and gives no XP, XP of the test once a day, the quick check does not replace a full result, about 20 repeated or weak options rewritten.
- Accepted limits: time limits live in the browser; the listening text reaches the browser because the device reads it aloud; no real AI provider, microphone or production backup was used in the checks.
