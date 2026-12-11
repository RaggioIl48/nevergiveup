# Upword 2.0

Objective: turn Upword into a learning system (teach, practise, produce, recall) without losing existing features or progress.
Branch: feat/upword-2 (single feature branch, delivery strategy ask-on-risk). Tests: npm test. Build: npx vite build.
Audit, architecture and curriculum map: docs/UPWORD-2.0.md.

## Specs

- S1 "Currículo estructurado y progresivo A1–C2." Stable ids, catalog, lazy bodies; only finished units are shown.
- S2 "Lecciones con explicaciones antes de las evaluaciones." Seven stages: LEARN, UNDERSTAND, GUIDED PRACTICE, CONTEXTUAL PRACTICE, ACTIVE RECALL, PRODUCTION, REVIEW. Existing lessons get an explanation first.
- S3 "Sistema amplio de phrasal verbs con diferentes significados y contextos." Senses, separability, Spanish-speaker errors, varied activities, per-sense tracking.
- S4 "Actividades variadas que exijan producción independiente."
- S5 "Vocabulario contextual y reutilizable." Collocations (MAKE vs DO), idioms, expressions, false friends.
- S6 "Repetición espaciada funcional." Adaptive intervals, Daily Review; one right answer never means mastered.
- S7 "Integración real con los módulos existentes." Speaking, Writing, Listening, Shadowing receive the learned targets.
- S8 "English Challenge funcional." Solo, categories, difficulty, timed rounds, streaks, explanations, per-category stats, failed questions return; ready for friends.
- S9 "Interfaz coherente y responsive." Home, Learning Path, Vocabulary, Phrasal Verbs, Daily Review, Speaking, Listening, Writing, Shadowing, English Challenge, Progress.
- S10 "Conservación del progreso de los usuarios actuales." New tables are additive and included in the backup.
- S11 "Ausencia de regresiones en autenticación, Speaking Coach, Writing Coach y Shadowing."

## Tasks

- [x] T1 (S1-S6) content engine: mastery, cards, activities, lessons, validation. Route: inline. Commits: 3ea9158, 8f2b3b2, 3ec1210.
- [x] T2 (S1-S5) first content: A1 unit, phrasal verbs, collocations, idioms, C1/C2 starters, briefs for the 30 existing lessons. Route: inline. Commits: 3ea9158, 8d575d7, 8f2b3b2, 3ec1210.
- [x] T3 (S6, S10) server: tables, backup, grading, review, production check. Route: inline. Risk item 1. Commits: f9999fd, 8f2b3b2.
- [x] T4 (S8) English Challenge. Route: inline. Commits: f9999fd, dd2c4e5, 8d575d7.
- [x] T5 (S7) Speaking, Writing and Shadowing links. Route: inline. Shares T3 server code. Commits: f9999fd, dd2c4e5.
- [x] T6 (S9) screens and navigation. Route: inline. Commits: dd2c4e5, f311c63.
- [x] T7 (S10, S11) migration check, suite, build, browser, independent verifier. Route: delegated verifier (risk item 1). Commits: 8f2b3b2, ad3b83f, 3ec1210.

## Log

- L1 (original request, verbatim)

  > UPWORD 2.0 — TRANSFORMACIÓN INTEGRAL EN UNA PLATAFORMA DE APRENDIZAJE REAL DEL INGLÉS
  > MISIÓN: Convertir Upword en una de las plataformas de aprendizaje de inglés más completas, pedagógicamente sólidas y efectivas posibles.
  > Prioridad: aprendizaje real, adquisición de vocabulario, comprensión, speaking, listening, writing, phrasal verbs, retención a largo plazo y progresión CEFR.
  > Nivel de exigencia: máximo. No quiero una simple actualización visual ni una ampliación superficial del contenido. Quiero una transformación profunda del sistema educativo de Upword.
  > 1. CONTEXTO Y ESTADO ACTUAL
  > Upword es una aplicación educativa de inglés desarrollada con:
  > 
  > * Backend: Node.js + Express.
  > * Frontend: Vite y componentes atómicos.
  > * IA: cadena de proveedores Groq → Gemini → DeepSeek.
  > * Base de datos: local en desarrollo y remota en producción.
  > * Tests: node --test.
  > * Build: npx vite build.
  > * Despliegue: Render.
  > 
  > Actualmente dispone de:
  > 
  > * 10 unidades.
  > * 30 lecciones.
  > * Aproximadamente 810 ejercicios.
  > * Contenido entre A2 y B2.
  > * Speaking Coach con evaluación CEFR A1–C2.
  > * Writing Coach.
  > * Shadowing.
  > * Autenticación.
  > * Sistema de XP y seguimiento del progreso.
  > 
  > El proyecto ya tiene una base funcional. NO quiero reconstruirlo desde cero.
  > Primero debes inspeccionar el repositorio, identificar la arquitectura real, revisar el contenido, las rutas, los componentes, los modelos de datos y los sistemas de evaluación.
  > Comprueba qué está implementado realmente antes de diseñar cambios.
  > Conserva las funcionalidades existentes, la compatibilidad con los datos de usuarios y los módulos que ya funcionan.
  > 2. OBJETIVO EDUCATIVO PRINCIPAL
  > Quiero que Upword consiga que una persona pueda pasar progresivamente de un nivel inicial hasta un dominio avanzado del inglés.
  > El aprendizaje debe ser acumulativo.
  > No quiero estudiantes que respondan correctamente 20 preguntas y después olviden todo.
  > Quiero que puedan:
  > 
  > * Comprender inglés hablado y escrito.
  > * Expresarse con naturalidad.
  > * Construir oraciones correctamente.
  > * Aprender vocabulario y utilizarlo espontáneamente.
  > * Comprender los phrasal verbs y las expresiones idiomáticas.
  > * Desenvolverse en conversaciones reales.
  > * Explicar opiniones y argumentar.
  > * Comprender diferentes contextos culturales y comunicativos.
  > * Recordar lo aprendido después de semanas y meses.
  > 
  > El sistema debe desarrollar las cuatro habilidades:
  > 
  > 1. Reading.
  > 2. Listening.
  > 3. Speaking.
  > 4. Writing.
  > 
  > Grammar y Vocabulary deben funcionar como componentes transversales de las cuatro habilidades, no como el objetivo final del aprendizaje.
  > 3. EXPANSIÓN MASIVA Y PROGRESIVA DEL CURRÍCULO
  > Diseña una nueva estructura curricular completa desde A1 hasta C2.
  > No te limites a ampliar las 30 lecciones actuales.
  > Quiero un programa educativo considerablemente más grande, con cientos de lecciones y miles de actividades, pero con una progresión cuidadosamente diseñada.
  > Como objetivo inicial, estudia la posibilidad de implementar:
  > 
  > * 6 niveles CEFR: A1, A2, B1, B2, C1 y C2.
  > * Entre 8 y 12 unidades por nivel.
  > * Entre 8 y 12 lecciones por unidad.
  > * Entre 12 y 20 actividades por lección.
  > 
  > Esto permitiría construir un currículo de aproximadamente 384–864 lecciones.
  > Estas cifras son objetivos de planificación, no una autorización para generar contenido repetitivo o de baja calidad.
  > Cada nivel debe tener:
  > A1: vocabulario esencial, presentaciones, familia, rutinas, necesidades básicas y estructuras fundamentales.
  > A2: situaciones cotidianas, experiencias, viajes, descripciones, pasado, futuro y comunicación funcional.
  > B1: conversaciones independientes, opiniones, experiencias, narraciones, explicaciones y comunicación social.
  > B2: argumentación, inglés profesional, conversaciones complejas, matices, expresiones naturales y comprensión de diferentes registros.
  > C1: fluidez avanzada, precisión, lenguaje académico y profesional, inferencias, matices y argumentación sofisticada.
  > C2: dominio avanzado, expresividad, precisión semántica, ironía, registros especializados y comprensión de textos y discursos complejos.
  > Cada unidad debe incluir objetivos medibles, vocabulario, estructuras, habilidades comunicativas, lecciones, evaluaciones y actividades de recuperación.
  > No permitas saltos artificiales entre niveles.
  > 4. SISTEMA ESPECIALIZADO DE PHRASAL VERBS
  > ESTA ES UNA DE LAS PRIORIDADES MÁS IMPORTANTES DEL PROYECTO.
  > Quiero que Upword tenga uno de los sistemas de aprendizaje de phrasal verbs más completos de la aplicación.
  > No quiero un diccionario de phrasal verbs con traducciones.
  > Quiero un sistema que enseñe a comprenderlos y utilizarlos activamente.
  > Cada phrasal verb debe disponer de una ficha educativa completa.
  > Ejemplo:
  > PHRASAL VERB: TAKE OFF
  > Debe enseñar:
  > 
  > * Significados principales.
  > * Diferencias entre significados según el contexto.
  > * Nivel CEFR aproximado.
  > * Pronunciación y audio.
  > * Separabilidad e inseparabilidad.
  > * Uso con objetos y pronombres.
  > * Estructuras gramaticales.
  > * Sinónimos y expresiones relacionadas.
  > * Errores frecuentes de estudiantes hispanohablantes.
  > * Ejemplos naturales.
  > * Diferencias con verbos equivalentes.
  > 
  > Debe incluir múltiples contextos:
  > 
  > 1. The plane takes off at 8 PM.
  > 2. Please take off your shoes.
  > 3. Her business really took off last year.
  > 4. He took two days off work.
  > 5. The comedian took off his boss perfectly.
  > 
  > El estudiante debe comprender que TAKE OFF no tiene un único significado.
  > Práctica obligatoria por cada phrasal verb
  > Cada elemento importante debe tener actividades variadas:
  > 
  > * Match the phrasal verb with its meaning.
  > * Complete the sentence.
  > * Choose the correct context.
  > * Identify the incorrect usage.
  > * Rewrite the sentence.
  > * Replace a formal verb with a phrasal verb.
  > * Choose the correct particle.
  > * Transform between tenses.
  > * Complete a conversation.
  > * Interpret a short dialogue.
  > * Listening comprehension.
  > * Translation from Spanish to English.
  > * Translation from English to Spanish.
  > * Create original sentences.
  > * Answer personal questions using the expression.
  > * Speak about a situation using the expression.
  > 
  > No quiero que las actividades sean simplemente 15 variaciones de selección múltiple.
  > Aprendizaje contextual
  > El mismo phrasal verb debe reaparecer en diferentes momentos y contextos.
  > Por ejemplo, si un estudiante aprende GIVE UP, debe volver a encontrarlo en:
  > 
  > * Una conversación cotidiana.
  > * Una situación laboral.
  > * Una historia.
  > * Un diálogo entre amigos.
  > * Un ejercicio de listening.
  > * Una actividad de writing.
  > * Una evaluación posterior.
  > * Una actividad oral sin pistas.
  > 
  > El objetivo es pasar de reconocimiento pasivo a producción espontánea.
  > Construye un sistema de seguimiento que registre qué significados y estructuras domina el estudiante, no solamente si conoce la traducción.
  > 5. VOCABULARIO INTELIGENTE
  > Construye un sistema de adquisición de vocabulario que vaya más allá de memorizar palabras.
  > Cada palabra importante debe poder enseñarse mediante:
  > 
  > * Definición en inglés.
  > * Traducción contextual al español.
  > * Pronunciación.
  > * Audio.
  > * Categoría gramatical.
  > * Colocaciones habituales.
  > * Sinónimos.
  > * Antónimos.
  > * Diferentes contextos.
  > * Ejemplos naturales.
  > * Errores comunes.
  > * Nivel CEFR.
  > * Relaciones con otras palabras.
  > 
  > Prioriza especialmente:
  > 
  > * Phrasal verbs.
  > * Collocations.
  > * Idioms.
  > * Expressions.
  > * Connectors.
  > * Academic vocabulary.
  > * Business English.
  > * Conversational English.
  > * Word formation.
  > * False friends para hispanohablantes.
  > 
  > Enseña las palabras dentro de frases y situaciones reales.
  > Por ejemplo, no enseñes únicamente MAKE.
  > Enseña:
  > 
  > * Make a decision.
  > * Make progress.
  > * Make an effort.
  > * Make a mistake.
  > * Make money.
  > * Make sense.
  > 
  > Explica por qué se utiliza MAKE y no DO en cada contexto.
  > 6. LECCIONES CON UNA METODOLOGÍA REAL DE ENSEÑANZA
  > Actualmente, muchas actividades presentan una pregunta y revelan la explicación después de responder.
  > Quiero cambiar ese enfoque.
  > Cada lección debe seguir una secuencia pedagógica:
  > ETAPA 1 — LEARN
  > Presentación del concepto.
  > Explicación clara en inglés, con apoyo en español cuando sea necesario.
  > Debe incluir ejemplos y situaciones comunicativas.
  > ETAPA 2 — UNDERSTAND
  > El estudiante compara ejemplos, identifica patrones y comprende cómo funciona el concepto.
  > ETAPA 3 — GUIDED PRACTICE
  > Ejercicios con pistas y retroalimentación progresiva.
  > ETAPA 4 — CONTEXTUAL PRACTICE
  > Uso del concepto en diferentes contextos.
  > ETAPA 5 — ACTIVE RECALL
  > Recuperación de lo aprendido sin mostrar inmediatamente la respuesta.
  > ETAPA 6 — PRODUCTION
  > El estudiante construye sus propias oraciones o produce una respuesta escrita u oral.
  > ETAPA 7 — REVIEW
  > Evaluación de dominio, identificación de errores y programación de repasos.
  > Cada lección debe sentirse como una clase pequeña y bien diseñada, no como un formulario de preguntas.
  > 7. PREGUNTADOS — ENGLISH CHALLENGE
  > Construye una sección inspirada en Preguntados.
  > Debe ser una experiencia divertida, competitiva y educativa.
  > Incluye categorías como:
  > 
  > * Vocabulary.
  > * Phrasal Verbs.
  > * Grammar.
  > * Listening.
  > * Reading.
  > * Expressions.
  > * Idioms.
  > * Sentence Building.
  > * Real-life English.
  > * Advanced English.
  > 
  > Debe permitir:
  > 
  > * Partidas individuales.
  > * Retos progresivos.
  > * Preguntas aleatorias.
  > * Diferentes dificultades.
  > * Rondas contrarreloj.
  > * Rachas de respuestas correctas.
  > * Explicaciones después de cada respuesta.
  > * Estadísticas por categoría.
  > * Repetición de preguntas falladas.
  > 
  > Diseña una arquitectura que permita añadir posteriormente partidas multijugador entre amigos.
  > No sacrifiques la calidad educativa por la competitividad.
  > Una respuesta incorrecta debe convertirse en una oportunidad de aprendizaje.
  > Las preguntas deben proceder de contenido validado de Upword, no de una generación aleatoria sin control de calidad.
  > 8. REPASO ESPACIADO Y RETENCIÓN
  > Implementa un sistema de repetición espaciada.
  > Quiero que Upword recuerde qué conceptos necesita repasar cada estudiante.
  > El sistema debe considerar:
  > 
  > * Respuestas correctas e incorrectas.
  > * Tiempo transcurrido desde el último repaso.
  > * Número de errores.
  > * Dificultad del concepto.
  > * Confianza demostrada.
  > * Capacidad de utilizarlo en contextos diferentes.
  > * Producción escrita y oral cuando exista evidencia suficiente.
  > 
  > Un estudiante no debe considerarse experto en un phrasal verb porque respondió correctamente una pregunta.
  > Debe demostrar que puede reconocerlo, comprenderlo y utilizarlo.
  > Implementa una estrategia de repetición espaciada basada en evidencia, con intervalos adaptativos.
  > Crea una sección de Daily Review donde aparezcan las actividades que conviene recuperar ese día.
  > 9. INTEGRACIÓN CON SPEAKING, LISTENING Y WRITING
  > Este punto es fundamental.
  > No quiero que las lecciones vivan aisladas de los módulos existentes.
  > Integra el nuevo currículo con:
  > Speaking Coach
  > Después de aprender determinados conceptos, el estudiante debe recibir actividades orales que le exijan utilizarlos.
  > Ejemplo:
  > Después de aprender GIVE UP, presentar:
  > "Tell me about something difficult you didn't give up on."
  > La evaluación debe identificar si utiliza correctamente el vocabulario objetivo y mantener las cinco dimensiones CEFR existentes.
  > No inventes errores ni atribuyas expresiones al estudiante que no aparecen en su transcripción.
  > Listening
  > Incorpora audios y diálogos con diferentes hablantes, velocidades, acentos y situaciones.
  > Incluye:
  > 
  > * Comprensión general.
  > * Identificación de detalles.
  > * Interpretación contextual.
  > * Reconocimiento de expresiones.
  > * Comprensión de phrasal verbs.
  > * Dictation.
  > * Listening con preguntas de seguimiento.
  > 
  > Writing Coach
  > Incluye actividades para aplicar el vocabulario y las estructuras aprendidas en:
  > 
  > * Mensajes.
  > * Correos.
  > * Historias.
  > * Opiniones.
  > * Descripciones.
  > * Argumentaciones.
  > * Textos académicos y profesionales.
  > 
  > Shadowing
  > Conecta las expresiones y estructuras de las lecciones con ejercicios de pronunciación y fluidez.
  > 10. INTELIGENCIA ARTIFICIAL COMO TUTOR PERSONAL
  > Upword debe comportarse progresivamente como un profesor personal.
  > Debe conocer el progreso de cada estudiante y adaptar las actividades.
  > Ejemplos:
  > 
  > * Si confunde TAKE OFF y TAKE UP, debe trabajar la diferencia.
  > * Si reconoce una expresión, pero no puede utilizarla, debe proponer actividades de producción.
  > * Si comete errores repetidos con tiempos verbales, debe recuperar esas estructuras.
  > * Si domina un tema, debe aumentar progresivamente la complejidad.
  > * Si tiene dificultades para comprender audios, debe adaptar el entrenamiento.
  > 
  > La IA debe generar explicaciones, ejemplos y ejercicios personalizados cuando sea apropiado.
  > Pero establece controles de calidad:
  > 
  > * No inventar reglas gramaticales.
  > * No generar ejemplos incorrectos.
  > * No asignar niveles CEFR arbitrarios.
  > * No repetir preguntas innecesariamente.
  > * No enseñar traducciones como si fueran equivalencias universales.
  > * No modificar el contenido curricular validado sin control.
  > * Diferenciar errores reales de preferencias estilísticas.
  > 
  > Prioriza contenido estructurado y validado para las lecciones fundamentales. Utiliza IA para personalización, explicaciones adicionales y actividades complementarias.
  > 11. REDISEÑO COMPLETO DE LA EXPERIENCIA
  > Quiero una interfaz moderna, atractiva y profesional.
  > Debe sentirse como una aplicación educativa de primer nivel.
  > Diseña una navegación clara:
  > 
  > * Home / Dashboard.
  > * Learning Path.
  > * Vocabulary.
  > * Phrasal Verbs.
  > * Daily Review.
  > * Speaking.
  > * Listening.
  > * Writing.
  > * Shadowing.
  > * English Challenge.
  > * Progress.
  > 
  > La pantalla principal debe mostrar:
  > 
  > * Nivel actual.
  > * Progreso del nivel.
  > * Objetivos diarios.
  > * Lección recomendada.
  > * Vocabulario pendiente de repaso.
  > * Racha de aprendizaje.
  > * Fortalezas y debilidades.
  > * Acceso rápido a continuar aprendiendo.
  > 
  > Cada pantalla debe compartir un sistema visual coherente.
  > Prioriza legibilidad, facilidad de navegación, animaciones discretas, responsive design y accesibilidad.
  > No quiero una interfaz recargada de elementos de gamificación.
  > El aprendizaje debe ser el protagonista.
  > 12. EVALUACIÓN Y MEDICIÓN DEL APRENDIZAJE
  > Construye evaluaciones que midan dominio real.
  > Diferencia:
  > 
  > * Reconocimiento.
  > * Comprensión.
  > * Recuperación de memoria.
  > * Aplicación contextual.
  > * Producción independiente.
  > * Retención a largo plazo.
  > 
  > El progreso debe reflejar competencias demostradas, no únicamente XP, tiempo de uso o cantidad de respuestas.
  > Desarrolla informes que permitan identificar:
  > 
  > * Vocabulario dominado.
  > * Phrasal verbs dominados.
  > * Estructuras gramaticales consolidadas.
  > * Comprensión auditiva.
  > * Comprensión lectora.
  > * Capacidad de expresión.
  > * Conceptos pendientes.
  > * Evolución por nivel CEFR.
  > 
  > No declares que un estudiante domina un nivel completo basándote exclusivamente en ejercicios de selección múltiple.
  > 13. ARQUITECTURA Y CALIDAD TÉCNICA
  > Inspecciona y conserva la arquitectura existente.
  > Diseña un sistema escalable de contenido educativo.
  > Cada lección, pregunta, expresión y phrasal verb debe tener una estructura de datos consistente.
  > Considera:
  > 
  > * Identificadores estables.
  > * Versionado de contenido.
  > * Relaciones entre conceptos.
  > * Etiquetas CEFR.
  > * Contextos de uso.
  > * Dificultad.
  > * Tipos de actividad.
  > * Seguimiento individual.
  > * Historial de respuestas.
  > * Programación de repasos.
  > * Validación de contenido.
  > * Compatibilidad con los datos actuales.
  > 
  > Evita almacenar contenido educativo repetido innecesariamente.
  > Evita cargar cientos de lecciones completas al mismo tiempo.
  > Implementa carga progresiva y optimización de consultas.
  > Garantiza que los cambios no destruyan el progreso existente de los usuarios.
  > No expongas claves de IA ni credenciales en el frontend.
  > No introduzcas dependencias innecesarias.
  > 14. ESTRATEGIA DE IMPLEMENTACIÓN
  > No intentes resolver todo mediante una única modificación improvisada.
  > Trabaja en etapas integradas:
  > FASE A — AUDITORÍA Y ARQUITECTURA
  > Inspeccionar el repositorio, identificar limitaciones, diseñar el currículo, definir los modelos de datos y elaborar un plan de migración.
  > FASE B — MOTOR EDUCATIVO
  > Implementar la estructura de lecciones, explicaciones previas, ejercicios variados, vocabulario contextual y phrasal verbs.
  > FASE C — RETENCIÓN
  > Implementar repetición espaciada, recuperación activa y seguimiento del dominio individual.
  > FASE D — INTEGRACIÓN DE HABILIDADES
  > Conectar las lecciones con Speaking Coach, Writing Coach, Listening y Shadowing.
  > FASE E — ENGLISH CHALLENGE
  > Construir Preguntados, sus categorías, partidas individuales, estadísticas y arquitectura preparada para multijugador.
  > FASE F — INTERFAZ
  > Rediseñar navegación, dashboard, experiencia de lecciones y pantallas nuevas bajo un sistema visual coherente.
  > FASE G — VALIDACIÓN
  > Ejecutar pruebas automatizadas, verificar migraciones, comprobar las funcionalidades anteriores y realizar pruebas reales de aprendizaje.
  > Puedes paralelizar tareas independientes mediante ramas o worktrees, pero evita que varios agentes modifiquen simultáneamente los mismos archivos o contratos.
  > Establece responsables, interfaces de integración y criterios de aceptación antes de repartir trabajo.
  > 15. CRITERIOS DE ACEPTACIÓN
  > No declares terminado el proyecto simplemente porque compila.
  > Exijo:
  > 
  > 1. Currículo estructurado y progresivo A1–C2.
  > 2. Lecciones con explicaciones antes de las evaluaciones.
  > 3. Sistema amplio de phrasal verbs con diferentes significados y contextos.
  > 4. Actividades variadas que exijan producción independiente.
  > 5. Vocabulario contextual y reutilizable.
  > 6. Repetición espaciada funcional.
  > 7. Integración real con los módulos existentes.
  > 8. Listening y speaking conectados con el aprendizaje.
  > 9. English Challenge funcional.
  > 10. Interfaz coherente y responsive.
  > 11. Conservación del progreso de los usuarios actuales.
  > 12. Tests automatizados y build satisfactorios.
  > 13. Validación de la calidad pedagógica del contenido.
  > 14. Ausencia de regresiones en autenticación, Speaking Coach, Writing Coach y Shadowing.
  > 
  > Incluye pruebas específicas para comprobar que los phrasal verbs se presentan con múltiples significados cuando corresponde, que los ejercicios utilizan contextos distintos y que los repasos recuperan conceptos previamente aprendidos.
  > 16. RESULTADO FINAL
  > Quiero que Upword deje de sentirse como una colección de ejercicios de inglés y se convierta en un sistema completo de aprendizaje.
  > La persona debe entrar, aprender algo nuevo, comprenderlo, practicarlo, utilizarlo, recibir retroalimentación y volver a recuperarlo hasta dominarlo.
  > No confundas una gran cantidad de contenido con una gran experiencia educativa.
  > Prefiero 100 lecciones excelentes a 1.000 lecciones repetitivas, pero la arquitectura debe permitir alcanzar una biblioteca de cientos de lecciones de alta calidad.
  > REGLA FINAL: cada funcionalidad debe responder a una pregunta: ¿esto ayuda realmente a que el estudiante comprenda, recuerde o utilice mejor el inglés?
  > Si la respuesta es no, reconsidera su implementación.
  > Primero presenta la auditoría y la arquitectura propuesta. Después comienza la implementación por etapas, entregando funcionalidades reales, probadas e integradas. No te detengas en una propuesta conceptual ni reemplaces funcionalidades existentes con demostraciones ficticias.

- 2026-12-10: forecast is far above 400 authored lines; the user asked for an integral multi-stage transformation, so work continues in work-unit commits on one branch. PR slicing is pending the user's decision.

- L-verification (2026-12-10)
  - Suite: 147 pass, 0 fail. Production build: OK; the course content is not in the client bundle.
  - Browser, in-memory server and stub AI, 390x800 and 1280x860: every screen without horizontal overflow or console errors. Not repeated after the last two content fixes, which do not change screens.
  - Independent verifier, first round: migration, backups, concurrency, bad inputs, locked lessons and hints safe. Seven blockers (review date, unnatural keys, word order, right answers rejected, ambiguous options, one wrong grammar label, ungrammatical keys).
  - Second round, limited to those seven: six fixed. Four right answers still rejected and one regression in the detection of phrasal verbs with compound objects, both fixed in 3ec1210 with regression tests that run the reported sentences.
  - Voices: 1363 clips, none missing or unused.
  - Not verified: the real AI providers (npm run eval:coach is for the owner of the keys) and a real microphone.
  - Open: A1, C1 and C2 have one new unit each. Next content: more A1 and A2 units, then C1 and C2.
