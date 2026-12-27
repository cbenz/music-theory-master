# One mixed Quiz per Topic with type filters as Custom quizzes

_Status: accepted. Amends the Quiz and Custom quiz entries of GLOSSARY.md._

A Topic keeps one **Quiz** mixing the question types of its Question pool. There are no multiple Quizzes per Topic: multiple quizzes would split Progress, Awards and Review semantics by quiz and contradict the one-Activity Topic model. Narrowing question types (as well as length or difficulty) starts a **Custom quiz** session, which shares per-Question spaced repetition, does not validate the Topic and does not count toward its Awards or best score. The fixed Topic Quiz stays mixed.

The first Topic with several question types is **Hauteur des notes**: auditory comparison of two notes, visual multiple-choice comparison (buttons or keyboard) and construction of a higher or lower note on the piano roll. Its auditory comparison prompt is a dedicated Question prompt component showing two hidden-name pitched note buttons (each playable), a "play both" button, and answers "first / second / equal", revealing note names after answering.

## Considered options

- **Several Quizzes per Topic**: clearer per type, but changes Activity/Topic, Progress, Awards and Review models. Rejected.
- **One mixed Quiz with no filter**: simplest, but blocks learners from practising one question type at a time. Rejected in favour of Custom quiz filtering.
- **Count filtered sessions toward Topic completion and Awards**: lets a learner pick the easiest type only. Rejected.

## Consequences

- Question templates and pools can mix question types inside one Topic without changing Topic completion or Award rules.
- The Quiz start flow exposes a type filter that starts a Custom quiz when it narrows the pool.
