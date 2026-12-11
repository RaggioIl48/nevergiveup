# Upword 2.0: auditoría, arquitectura y etapas

Upword pasa de ser una colección de ejercicios a un sistema que enseña, hace practicar, pide producir y vuelve a preguntar. Este documento fija qué había, qué se construye y en qué orden.

## 1. Auditoría

| Área | Estado real | Consecuencia |
|---|---|---|
| Contenido | 10 unidades, 30 lecciones, 810 ejercicios, A2 a B2 | No hay A1, C1 ni C2 |
| Método | La pregunta aparece primero y la regla después | Evalúa antes de enseñar |
| Phrasal verbs | 1 por día, un significado y tres preguntas de opción múltiple | `take off` mezcla "quitarse" y "despegar" en una sola línea |
| Repaso | Sólo vuelven las preguntas falladas, en cajas fijas (1, 3, 7, 14, 30 y 60 días) | Lo que se acertó una vez no se repasa nunca |
| Dominio | Se mide por lección (mejor puntaje) | No se sabe qué conceptos domina cada persona |
| Corrección | El navegador decide si la respuesta es correcta | El avance no es verificable |
| Desbloqueo | Depende de la posición de la lección | Insertar una lección en el medio mueve el avance de todos |
| Backup | Copia una lista fija de tablas al Gist | Una tabla nueva que no se agregue se pierde en cada despliegue |
| Módulos | Speaking, Writing y Shadowing viven aparte | Nada de lo aprendido se pide después al hablar o escribir |
| Carga | Todo el contenido viaja en un solo archivo | No escala a cientos de lecciones |

Se conserva sin cambios: cuentas, XP, racha, lecciones actuales y su avance, exámenes, canciones, Shadowing, la cadena de IA y la rúbrica de Speaking.

## 2. Arquitectura

### 2.1 El concepto es la unidad de aprendizaje

Un concepto es algo que se puede saber o no saber: un significado de un phrasal verb, una estructura o una expresión. Cada uno tiene un identificador estable (`pv.take-off.leave-ground`) que no depende de su posición.

- **Ficha** (`content/course/phrasals.js`, `content/course/vocab.js`): definición, español en contexto, gramática, ejemplos por contexto, error típico y preguntas para producir.
- **Actividades**: se derivan de la ficha con reglas fijas. Una ficha produce unas quince actividades de tipos distintos sin repetir datos. La misma entrada siempre genera las mismas actividades, por eso el servidor puede corregirlas.
- **Lección**: ordena actividades en siete pasos (Learn, Understand, Guided practice, In context, Recall, Produce y Review).

### 2.2 Dominio

Cada respuesta cuenta como evidencia de un peldaño: reconocer, comprender, recordar, aplicar o producir.

| Estado | Qué hizo falta |
|---|---|
| Learning | Alguna respuesta |
| Recognised | Reconocer o comprender |
| Usable | Recordar y aplicar, en dos contextos distintos |
| Mastered | Lo anterior, una producción confirmada y haberlo recordado después de una espera real de unas tres semanas |

Una pregunta de opción múltiple nunca alcanza para `Mastered`. Una producción sólo cuenta si la IA confirma que el significado y la forma son correctos. Si la IA no está disponible, el texto se guarda como práctica y no como evidencia.

### 2.3 Repaso espaciado

El intervalo crece cuando se acierta después de esperar y se acorta al fallar. Crece más si la respuesta fue difícil (aplicar) que si fue fácil (reconocer), y menos si el concepto acumula errores. Acertar diez veces en el mismo día no alarga el intervalo. Daily Review elige, para cada concepto vencido, el peldaño más débil y un contexto que no se haya usado hace poco.

### 2.4 Datos

Las tablas nuevas se agregan sin tocar las existentes: `concepts` (dominio por persona), `skill_days` (aciertos por habilidad y día), `challenge_games`, `challenge_runs`, `challenge_questions` (última respuesta por pregunta), `challenge_points` (puntos por partida) y `placement_tests` (pruebas de nivel). Todas entran en el backup. El avance de las lecciones nuevas usa la tabla `progress` actual con identificadores nuevos, así que el avance anterior queda intacto.

El historial se guarda resumido por día y habilidad. Guardar cada respuesta haría crecer el Gist hasta superar su límite.

### 2.5 English Challenge

El servidor crea la partida con una lista fija de preguntas y corrige las respuestas. Una partida (`challenge_games`) puede tener varios intentos (`challenge_runs`). Para jugar entre amigos sólo falta invitar a otra persona a la misma partida.

**Digital Culture** es la parte principal del juego: ocho categorías sobre el mundo digital, con preguntas propias en `content/digital/`. Cada pregunta separa el nivel de inglés (A1 a C2) de la dificultad del tema (1 a 3). Después de responder se ve el resultado, la explicación en inglés, el apoyo en español, el vocabulario con un ejemplo y una pregunta para contestar en voz alta. Las palabras de las preguntas falladas entran en Daily Review; las demás se pueden agregar a mano.

- Modos: clásico (diez preguntas), contrarreloj (sesenta segundos; el reloj se detiene durante la explicación) y escalera (de A1 a C2 con tres vidas). Además hay un desafío diario de ocho preguntas y una lista de preguntas falladas.
- Se sube de nivel al responder 12 preguntas distintas del nivel con 75% de aciertos.
- Las partidas con contenido de las lecciones siguen disponibles en "English skills rounds", con sus estadísticas anteriores.

| Categoría | A1 | A2 | B1 | B2 | C1 | C2 | Total |
|---|---|---|---|---|---|---|---|
| Cada una de las ocho | 10 | 15 | 18 | 16 | 11 | 8 | 78 |
| Banco completo | 80 | 120 | 144 | 128 | 88 | 64 | 624 |

### 2.5.1 Prueba de nivel

La prueba (`content/placement/`, `server/placement.js`, `src/views/placement.js`) toma como referencia el TOEFL iBT vigente desde el 21 de enero de 2026: cuatro secciones, los mismos tipos de tarea y la escala de 1 a 6 con la equivalencia MCER que publica ETS.

| Sección | Tareas | Cómo se corrige |
|---|---|---|
| Reading | Completar letras, textos cotidianos y textos académicos | El servidor. La segunda parte se adapta al resultado de la primera |
| Listening | Elegir la respuesta, conversaciones, anuncios y charlas | El servidor. La segunda parte se adapta |
| Writing | Ordenar oraciones, correo y debate | El servidor (25%) y la IA (75%) |
| Speaking | Repetir oraciones y entrevista | El servidor (30%) y la IA (70%) |

| Escala 1 a 6 | 1 a 1.5 | 2 a 2.5 | 3 a 3.5 | 4 a 4.5 | 5 a 5.5 | 6 |
|---|---|---|---|---|---|---|
| MCER | A1 | A2 | B1 | B2 | C1 | C2 |

El resultado general es el promedio de las secciones medidas, redondeado a medio punto. Las respuestas correctas nunca llegan al navegador. La prueba se puede interrumpir entre partes y retomar durante siete días. Si la IA no está disponible, el resultado se marca como provisional y se puede volver a pedir la corrección. Una prueba casi vacía no cambia el nivel ni da XP. El control rápido de 20 preguntas sigue disponible como "Quick check".

Límites:

- El resultado es una estimación. No es un puntaje oficial ni tiene relación con ETS.
- La dificultad de cada pregunta se asignó por criterio, no con respuestas de personas reales. Las simulaciones comprueban el cálculo, no las preguntas.
- ETS no detalla en esas páginas la cantidad exacta de preguntas ni los minutos por tarea; los de Upword son propios.
- Las voces de Listening son las del navegador, y Speaking depende de su reconocimiento de voz: no se evalúa la pronunciación.
- La corrección de textos llega hasta B2, así que Writing difícilmente supera ese nivel.

### 2.6 Carga progresiva

El navegador recibe el catálogo (títulos y objetivos) y descarga cada bloque de contenido al abrirlo. El servidor conoce todo el contenido.

## 3. Mapa curricular

Cada nivel apunta a ocho unidades. La app sólo muestra unidades terminadas: el mapa es el objetivo y la sección 6 dice qué existe hoy.

| Nivel | Unidades |
|---|---|
| A1 | First conversations · People and family · My day · Food and shopping · Home and places · Abilities and requests · What is happening now · Yesterday |
| A2 | Daily life · Past, plans and future · Practical English · Everyday phrasal verbs · Make, do, have, take · Travel · Describing and comparing · Messages and invitations |
| B1 | Tenses and experience · Conditionals, modals and passives · Reporting and linking · Phrasal verbs for real life · Opinions and reasons · Telling stories · Work and study · Solving problems |
| B2 | Advanced grammar · Precise vocabulary · Academic English · Integrate and perform · Phrasal verbs with attitude · Arguing a case · Meetings and negotiation · Register and tone |
| C1 | Sounding precise · Nuance and stance · Academic argument · Professional influence · Idiomatic range · Inference and implication · Complex listening · Editing your own English |
| C2 | Irony and understatement · Rhetoric · Specialised registers · Wordplay and allusion · Subtle distinctions · Long-form discourse · Mediation · Personal style |

## 4. Etapas

| Etapa | Contenido | Estado |
|---|---|---|
| A | Auditoría, arquitectura y migración | Hecha |
| B | Motor de lecciones, fichas y primeras unidades | Primera entrega |
| C | Dominio por concepto y Daily Review | Primera entrega |
| D | Conexión con Speaking, Writing, Listening y Shadowing | Primera entrega |
| E | English Challenge individual | Primera entrega |
| F | Navegación, inicio y progreso | Primera entrega |
| H | Digital Culture, calibración de Speaking y prueba de nivel | Hecha, sin publicar |
| G | Pruebas con personas reales y ampliación del contenido | Pendiente |

## 5. Reglas de calidad del contenido

1. Cada lección explica antes de preguntar.
2. Cada ficha trae al menos tres contextos distintos y un error típico de hispanohablantes.
3. Las respuestas abiertas aceptan todas las variantes correctas previstas, incluido el orden del objeto.
4. Las opciones incorrectas de las frases con hueco se eligen a mano, para que ninguna sea también válida.
5. La IA personaliza y corrige producción. No escribe ni modifica el contenido base.
6. `npm test` rechaza fichas incompletas, identificadores repetidos, respuestas que no se corrigen a sí mismas y lecciones sin explicación.

## 6. Qué contenido existe hoy

| Nivel | Unidades nuevas (lecciones) | Lecciones originales |
|---|---|---|
| A1 | First conversations (6) | 0 |
| A2 | Everyday phrasal verbs (3) · Make or do? (1) | 9 |
| B1 | Phrasal verbs for real life (7) · Make, do and money (2) · False friends (2) · Say it like a friend (2) | 9 |
| B2 | Phrasal verbs with attitude (3) · Idioms with a picture (2) | 12 |
| C1 | Nuance and stance (2) | 0 |
| C2 | Irony and understatement (2) | 0 |

Son 32 lecciones nuevas, 66 fichas y 76 conceptos con seguimiento. A1, C1 y C2 están empezados, no completos: cada uno tiene una sola unidad.

## 7. Cómo agregar contenido

**Una ficha** (phrasal verb, colocación, idiom o expresión): agregar una entrada en `content/course/phrasals.js` o `content/course/vocab.js` copiando una existente, y sumar su identificador a una lección en `content/course/index.js`. Las actividades se generan solas.

**Una lección de gramática**: agregarla en `content/course/classes.js` con su explicación y sus actividades escritas a mano.

Después, `npm test` valida todo y `npm run generate` en `01-TOOLS/VOICES` graba las voces que falten. Los identificadores publicados no se cambian: el avance de las personas está guardado con ellos.
