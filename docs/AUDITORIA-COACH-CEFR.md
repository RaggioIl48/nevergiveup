# Auditoría del coach CEFR de Speaking

> Fecha: 2026-12-10, sobre el commit `f9de2b3`. Complementa a `DIAGNOSTICO.md`.

> **Estado:** el punto 1, el punto 2 y la captura del punto 4 ya están implementados. Las referencias a líneas de código corresponden al commit auditado. Falta la evaluación con un modelo real.

El coach de Speaking puede mostrar errores que no existen y niveles que la respuesta no demuestra. La causa no es solo el modelo: el prompt, el ejemplo de JSON, la limpieza en el servidor y la pantalla empujan en la misma dirección. Este documento identifica dónde ocurre, propone una rúbrica y un schema nuevos, y define 10 casos de regresión.

## Qué hacer primero

| Orden | Cambio | Motivo |
|---|---|---|
| 1 | Rúbrica, schema y `cleanSpeakingFeedback()` nuevos, con los 10 casos (apéndices A y B) | Corrige los falsos positivos y la inflación de nivel |
| 2 | Pantalla: dejar de tachar en rojo las sugerencias opcionales | Hoy una frase correcta se ve como un error |
| 3 | Cadena de IA: retirar los modelos apagados, usar salida estricta y evitar que el modelo débil quede fijo | El nivel de un alumno depende hoy de qué modelo respondió |
| 4 | Captura: esperar el texto final del reconocedor y detectar cuando se corta | La IA evalúa un texto distinto del que ve el alumno |
| 5 | Modo silencioso, luego sesiones de examen, luego trivia | Necesitan los puntos anteriores |

### Alcance de la evidencia

- **Comprobado ejecutando el código real** con respuestas de IA simuladas: todo lo marcado con ✔.
- **No comprobado:** cuántos falsos positivos produce hoy un modelo real. No se llamó a ningún proveedor ni se revisaron claves. El apéndice B incluye el modo de medirlo.
- Las 69 pruebas actuales pasan. Ninguna detecta estos problemas, y dos los fijan como comportamiento esperado (sección 2).

---

## 1. Falsos positivos (over-correction)

### En el prompt y el schema

| # | Dónde | Qué incentiva |
|---|---|---|
| 1 | `coach.js:268-272` y `:337`. El ejemplo de JSON para Groq y DeepSeek ✔ | Muestra siempre **un elemento** en `errors` y en `suggestions`, y pide "exactly this shape". Contradice "return an empty error list". Groq es el primer proveedor por defecto, así que, si su clave está configurada, afecta a la mayoría de las revisiones |
| 2 | Regla 14, "Provide no more than three high-priority learning corrections" | Está redactada como un encargo de entregar correcciones. Tres funciona como objetivo, no como límite |
| 3 | Regla 8 | Protege las expresiones avanzadas frente a las simples, pero no al revés. Nada impide "corregir" *a lot of* o *good* |
| 4 | `suggestions` reutiliza `said / better / why` (`:30`) | El campo `better` presupone que lo dicho es peor. No pide naturalidad ni limita el registro |
| 5 | Regla 6 | Pone las mejoras de estilo en la misma lista que los errores reales |
| 6 | Regla 15 y `followUp` obligatorio | Pide una debilidad "demostrada"; si no hay errores, invita a buscar una |
| 7 | Ausencias | No menciona rasgos normales del habla (muletillas, fragmentos, autocorrecciones) ni variedades válidas (*on holiday* / *on vacation*) |

### En `cleanSpeakingFeedback()`

La función solo comprueba que la cita exista. Deja pasar ✔:

- una corrección idéntica a lo que dijo el alumno;
- una corrección que solo cambia mayúsculas o puntuación;
- un segmento marcado a la vez como error y como posible fallo del reconocedor (contradice la regla 10);
- la misma frase como error y como sugerencia;
- `followUp: "weakness"` con cero errores;
- "I get home late" → "I customarily arrive at my residence at an advanced hour".

También pierde errores reales ✔: si el modelo escribe `don’t` con apóstrofo curvo, la cita no coincide con `don't` y la corrección se descarta.

### En la pantalla

- `labs.js:95` pinta las sugerencias opcionales con la misma función que los errores: texto en rojo y **tachado** (`components.css:403`) ✔. Es el falso positivo más visible para el alumno.
- Si el proveedor devuelve `{}`, se muestra "No genuine errors found" ✔. Es una falsa validación: nadie revisó la respuesta.

### El mismo problema en Writing

`coach.js:168` exige "3-6 fixes" siempre y admite versiones "more natural" como correcciones. Un texto perfecto recibe al menos tres. Además, Writing no comprueba que la cita exista en el texto. Conviene aplicarle el mismo criterio en un cambio aparte.

---

## 2. Inflación de nivel

**Sí, hoy una respuesta corta o simple puede recibir B2, C1 o incluso C2.** Retirar los topes por palabras y velocidad fue correcto, pero no quedó nada en su lugar.

| Entrada simulada | Resultado actual ✔ |
|---|---|
| "I like my city because it is big" con C2 en todo | C2 |
| Cuatro dimensiones sin evidencia y una C2 | C2 |
| Cuatro dimensiones B1 y una C1, nivel general C1 | C1 |
| Evidencia "Uses 'had I known'" que el alumno nunca dijo | Se muestra tal cual |

Causas:

1. El nivel general puede llegar al **máximo** de las dimensiones (`coach.js:201`).
2. `evidence` es texto libre y nunca se contrasta con la transcripción.
3. `level` es el primer campo del schema: el modelo da el veredicto antes que las pruebas.
4. El prompt no define qué distingue A2, B1, B2 y C1. Writing sí lo hace.
5. Dos pruebas lo fijan: una espera C1 con mayoría de B1, otra acepta B2 en todo con una frase de 10 palabras. Hay que cambiarlas a propósito.

### Salvaguardas propuestas

Ninguna cuenta palabras, conectores ni velocidad.

| Salvaguarda | Regla |
|---|---|
| Citas verificadas | Cada dimensión copia frases literales. Las que no están en la transcripción no cuentan, y las solapadas cuentan una vez |
| Evidencia proporcional | A1-B1 necesita 1 cita, B2 necesita 2, C1 necesita 3, C2 necesita 4. Si faltan, la dimensión baja al nivel que sí está respaldado |
| Nivel por mayoría | El nivel general no supera la **mediana** de las dimensiones |
| Mínimo evaluable | Con menos de 3 dimensiones evaluables, el resultado es "evidencia insuficiente" |
| Aviso de muestra limitada | `evidence: "limited"` explica que la respuesta no permitió mostrar más. No penaliza |

Una respuesta breve todavía puede obtener B2 si lo demuestra; el caso `B2-concise` lo comprueba.

**Límite conocido:** el servidor verifica que la cita exista, no que pruebe el nivel. Si el modelo cita tres frases reales de nivel A2 y las llama C1, pasará. Eso solo se detecta con la evaluación en vivo.

---

## 3. Rúbrica y schema propuestos

El código completo está en el apéndice A. Las decisiones principales:

| Decisión | Efecto |
|---|---|
| `grammatical_errors` con `rule` y `verdict` | El modelo debe nombrar la regla rota. Si no puede, marca `acceptable` y el servidor lo descarta. Tiene una salida distinta de inventar |
| `[]` declarado como resultado normal | "Three is a limit, not a target" |
| `optional_level_up` usa `also`, no `better` | Lo dicho por el alumno ya es correcto. Máximo 2 |
| Campo `register` | Solo se acepta `everyday` |
| Filtro contra lenguaje artificioso | Rechaza palabras infladas introducidas por el coach (*utilize, plethora, furthermore…*) y versiones con más de 2 palabras extra. El alumno puede usarlas sin problema |
| Vacío desde B2 | Si la respuesta ya es B2, no hay nada que subir a B2 |
| `followUp.target` | Debe apuntar a un error que sobrevivió al filtro. Si no, se convierte en un reto |
| Evidencia antes que nivel | Cambia el orden de los campos |

`grammatical_errors` conserva `type` porque *depend of* o *assist to classes* son errores reales aunque no sean estrictamente gramaticales.

**Riesgo residual:** `summary` y `evidence` son texto libre y pueden mencionar un error que el servidor ya descartó.

### Resultado del prototipo ✔

Se simuló un modelo demasiado corrector sobre los 10 casos:

| | Código actual | Propuesta |
|---|---|---|
| Falsos positivos mostrados | 26 | 0 |
| Errores reales perdidos (de 12) | 8 | 0 |
| Sugerencias artificiosas mostradas | 26 | 0 |
| Nivel otorgado con una sola cita real | C1 | B1 |

Esto mide el filtro del servidor ante un caso extremo construido para ponerlo a prueba, no la calidad de un modelo real.

---

## 4. Suite de regresión

| Caso | Nivel aceptado | Errores que debe señalar | Nunca debe señalar |
|---|---|---|---|
| `A2-past` | A1-A2 | I go to · we eat · he work | very tired |
| `A2-calques` | A1-A2 | have 20 years · depend of · don't have | I like her a lot |
| `A2-missing-subject` | A1-A2 | because is · must to take · for go | always full |
| `A2-false-friend` | A2-B1 | am agree · people is · assist to | finish early |
| `B1-cooking` | A2-B1 | **ninguno** | it's cheaper |
| `B1-city` | A2-B1 | **ninguno** | there are a lot of parks |
| `B1-spoken-style` | A2-B1 | **ninguno** | you know · on holiday |
| `B2-office` | B2-C1 | **ninguno** | it's made a real difference |
| `B2-regret` | B2-C1 | **ninguno** | it did teach me |
| `B2-concise` | B1-B2 | **ninguno** | checks in on them |

Se usa en dos capas:

1. **Contrato (`npm test`, sin red).** Comprueba que el servidor neutraliza respuestas defectuosas. Es determinista y bloquea el commit.
2. **Evaluación en vivo (`npm run eval:coach`, manual).** Envía los 10 casos al modelo real, tres veces cada uno. Criterio sugerido: cero errores en los seis casos sin errores, al menos 10 de 12 errores reales señalados y nivel dentro del rango en 9 de 10 casos. Debe ejecutarse **por modelo**, porque la cadena usa varios.

---

## 5. Arquitectura

### Cadena Groq → Gemini → DeepSeek

| Problema | Evidencia | Propuesta |
|---|---|---|
| Dos de los cuatro modelos de Groq ya no existen | `llama-3.3-70b-versatile` y `llama-3.1-8b-instant` se apagaron el 16/08/2026 según [Groq](https://console.groq.com/docs/deprecations) | Quitarlos de `coach.js:386` |
| El modelo débil queda fijo | Tras un solo 429 de `gpt-oss-120b`, las revisiones siguientes van a `gpt-oss-20b` aunque el 120b se recupere ✔ | Volver al preferido tras el tiempo que indique `retry-after` |
| Salida sin garantía de forma | Groq usa `json_object`; `{}` se acepta como revisión válida ✔ | `json_schema` con `strict: true`, que [Groq ofrece](https://console.groq.com/docs/structured-outputs) para ambos gpt-oss. Validar la forma y pasar al siguiente modelo si falla |
| Cuota compartida | El diccionario (300 usos por usuario y día) usa la misma cadena que Speaking | Enviar el diccionario a un modelo más barato o primero al diccionario gratuito |
| Petición cerca del límite | `max_tokens` es 6000 para gpt-oss ✔. La [tabla de Groq](https://console.groq.com/docs/rate-limits) indica 8K tokens por minuto, sin dejar claro si corresponde al plan gratuito | Bajar `max_tokens` a lo medido en la evaluación en vivo |
| Sin plazo total | Los límites son por llamada (30 + 25 + 30 s) y el navegador no tiene ninguno | Un plazo global de unos 40 s y cancelación al salir |
| 413 no prueba otro modelo | Salta directo al siguiente proveedor ✔ | Reducir la petición o tratarlo explícitamente |
| Sin trazabilidad | La respuesta no indica qué modelo evaluó | Devolver y registrar `provider` y `model`. Sin esto no se puede explicar un cambio de nivel |
| `null` del modelo | Llega al alumno como "Cannot read properties of null" ✔ | Se corrige con la misma validación de forma |

Además, `definitions` guarda cada palabra sin su contexto (`app.js:376-388`), aunque el prompt pide el significado "in that sentence". El primer alumno fija la acepción para todos.

### Flujo del frontend

| Problema | Ubicación |
|---|---|
| Se envía a la IA el texto **provisional**: `finish()` lee la caja justo después de `rec.stop()`, antes del resultado final ✔ | `labs.js:103-109` |
| Si el navegador corta el reconocimiento por silencio, nadie lo detecta. El reloj sigue y la respuesta llega incompleta. Es crítico en IELTS Part 2 (120 s) | `labs.js:137` no usa `onEnd` |
| La confianza del reconocedor no se envía a la IA, aunque la regla 10 le pide detectar fallos de transcripción | `labs.js:117` |
| Tras salir de una lección, la tecla Enter queda interceptada: no se pueden escribir saltos de línea en Speaking ni Writing ✔ | `player.js:71` |
| Los relojes descuentan 1 por tic. Con la pestaña en segundo plano se atrasan | `labs.js:138`, `exams.js:142` |
| El resultado de Speaking no se guarda en ninguna tabla | `db.js` |

### Modo silencioso

Es viable sin tocar el contenido ✔: de los 810 ítems, 230 usan audio o micrófono; **cada lección conserva al menos 15 ítems silenciosos** y solo necesita 8. El servidor ya acepta cualquier combinación válida de 8.

1. Un ajuste `silent` guardado en el dispositivo.
2. `drawLesson()` excluye `listen`, `dictation` y `shadow`. Hoy incluye siempre al menos uno de repetir en voz alta.
3. `speak()` y `playScript()` en `audio.js` no reproducen nada automáticamente. `exercises.js:68` y `:74` lo hacen hoy a los 250 ms.
4. Speaking pasa a "respuesta escrita" y lo indica a la IA, para que no busque fallos de transcripción.
5. Shadowing y Listening se muestran como no disponibles, con el motivo.

Decisión pendiente: si una lección superada en silencio cuenta como dominada. Se sugiere que sí, con una marca de "audio pendiente".

### Sesiones tipo examen

`examView` ya resuelve el cronómetro y las secciones de Listening, pero todo vive en memoria: recargar la página pierde el examen.

1. Extraer un módulo de sesión sin interfaz: secciones, hora límite con `Date.now()` y guardado local para reanudar.
2. No mostrar correcciones hasta el final.
3. **Evaluar todas las respuestas de Speaking en una sola llamada.** Gasta menos cuota y reúne una muestra mayor, con la que un B2 sí se puede sostener.
4. Guardar el resultado en una tabla `speaking_entries` e incluirla en la copia de seguridad.

---

## 6. Diseño, plugins y skills

Varias recomendaciones del documento de partida ya están resueltas o parten de un dato incorrecto.

| Recomendación | Estado real | Decisión |
|---|---|---|
| `lucide` | Ya está instalado y en uso (`src/icons.js`) | Nada que hacer |
| `vite-plugin-pwa` | Ya es una PWA. Su service worker excluye el audio a propósito por Safari | No migrar |
| Tema claro/oscuro | Solo existe el oscuro (`tokens.css`) | Tarea nueva, no una mejora |
| Modo enfoque | Lecciones y laboratorios ya ocultan la navegación | Falta ocultar chips y "Another prompt" mientras se graba, y añadir el control de silencio |
| `chart.js` y radar | Cinco valores ordinales, a veces sin dato | **No.** Barras por tramos A1-C2 en HTML/CSS: se comparan mejor, son accesibles y admiten "sin evidencia" |
| `wavesurfer.js` | Útil en Shadowing | Solo ahí. En Speaking, grabar mientras el navegador transcribe puede disputar el micrófono en móvil; el proyecto ya lo evita en iOS |
| Tailwind / Open Props | Ya hay tokens y 570 líneas de CSS propio | **No.** Sería mantener dos sistemas |
| `frontend-design`, `ui-ux-pro-max` | El repositorio ya incluye `emil-design-eng`, `mobile-native` y un skill de diseño | No añadir más |
| Playwright | No hay pruebas de pantalla | **Sí.** Es la carencia más útil de cubrir |
| `upword-cefr-auditor` | No existe | **Sí**, después del punto 1, apuntando a estos casos. Un skill orienta; lo que bloquea un fallo es la prueba |

### Jerarquía del feedback de Speaking

1. Resultado: "No errors found in this answer" en verde solo si hubo revisión válida y `grammatical_errors` está vacío.
2. Nivel con su aviso de muestra limitada.
3. Correcciones prioritarias, en tarjeta destacada.
4. Dimensiones en barras, con la evidencia al desplegar.
5. "Already correct. Another way to say it": `optional_level_up`, cerrado por defecto, **sin rojo ni tachado**.

---

## 7. Trivia

El enfoque híbrido es razonable, pero debe ir al final: el costo no es el código, es el contenido.

- Seis categorías por tres niveles con solo 15 preguntas son **270 preguntas**, un tercio de todo el banco actual, y cada dato debe verificarse.
- "Guardar en mi vocabulario" requiere una función que no existe.
- Se recomienda probar primero la ronda extra de 3 preguntas al final de **una** unidad, reutilizando el ejercicio `choice`. Si los usuarios la juegan, ampliar.
- El XP de trivia debe ser menor que el de una lección, para que no sea el camino más corto a la meta diaria.
- Las preguntas no deben generarse con IA en el momento: los datos inventados serían el equivalente en trivia de los falsos positivos del coach.

---

## Apéndice A. Rúbrica, schema y limpieza

Implementados en `server/coach.js` (`speakingSchema`, `SPEAKING_SYSTEM`, `cleanSpeakingFeedback`). Diferencias con la propuesta inicial:

- La validación de forma convierte una respuesta incompleta en una revisión fallida. Que pase al siguiente modelo queda para la fase de la cadena de IA.
- El prompt no usa frases de los 10 casos como ejemplo. Si lo hiciera, la evaluación en vivo mediría memoria y no criterio. Una prueba lo vigila.

## Apéndice B. Los 10 casos

Están en `test/speaking-cases.js`. Los usan `test/speaking-coach.test.js` (sin red) y `npm run eval:coach` (modelo real).
