# English Challenge: a game hub and an arcade question screen

## Why
The Digital Culture rounds of English Challenge behave like a lesson: pick an answer, press Check, read a long
explanation panel (translation, new words, "say it aloud"). The owner wants the Challenge to feel like a video game
(Preguntados, Kahoot, Trivia Crack), not like an educational screen. The rest of the platform stays as it is.

## Goals
- A question screen with game rhythm: tap to answer, instant feedback in place, automatic advance.
- A hub that uses the screen: one clear "Play" action, categories as cards, the wheel as a side mode.

## Non-goals
- No change to lessons, Learn, Speaking, Writing, auth, data, backups or the server API.
- No new dependencies, no new question content.

## Decisions (approved by the owner)
- Approach: game hub plus arcade question screen (not a light reorder).
- Questions of kind choice, read, listen and dialogue (this includes true/false): tapping an option answers. No Check button.
- Feedback in place: the right option lights up, a wrong one shakes and turns red, one short line says why.
  A right answer moves on by itself after about one second; a wrong one waits for a tap on Continue.
- Translation, new words, "Add to review" and the speaking prompt leave the round. The result screen already lists
  the words added to the Daily Review and the questions missed.
- Kinds that cannot be answered with one tap (type, order, match, fix, transform, dictation) keep a button, named "Lock in".
- Mascots leave the feedback of arcade rounds.

## Question screen
- Top bar: exit, lives or clock, streak, points, mute. Progress line in the category colour.
- A big question card tinted with the category colour; the default prompt ("Choose the correct answer") is hidden,
  a custom one such as "True or false?" stays.
- Answers in a 2x2 grid from 520 px up, one column below.
- Desktop: a centred board with a category-coloured backdrop instead of a narrow column.

## Hub
- Two columns from 900 px: left, the "Play" card (daily challenge, level, points, streak) and the three modes;
  right, categories as cards with medals, in tabs Tech / Pop / All. One column on a phone, Play first.
- The wheel becomes a side mode with six random categories per visit and a smaller size.

## Approaches considered
1. Game hub plus arcade question screen (chosen): biggest change in feel, contained in the Challenge files.
2. Only reorder and compact the current page: cheaper, but it would still read as a form.

## Left to the builder
Class names, spacing, exact animation timings, and how the shared player exposes the "tap to answer" and
"feedback in place" options (the lessons must keep their current behaviour byte for byte).

## Risk
Item 3 only in the sense that `runPlayer` and `renderExercise` are shared with lessons: both gain optional,
default-off behaviour, and lesson tests must keep passing.
