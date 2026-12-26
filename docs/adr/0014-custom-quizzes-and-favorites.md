# Custom quizzes and Favorites

_Status: accepted. Extends ADR 0010 (One spaced-repetition state per Question shared across quiz entry points) and supersedes its list of quiz entry points._

There is no quiz history and no separate saved custom quiz entity. A **Custom quiz** is an ephemeral configuration and session built at `/custom-quiz/create` from Generators and constraints, question classification restrictions, length, difficulty and allowed Representations. Incompatible or insufficient combinations are refused with a clear validation message. The title is optional and auto-generated from constraints when empty.

A Custom quiz persists only when starred as a **Favorite**. One star control sits at the top right on the builder and on the session. Starring during execution captures the current configuration; modifying the parameters of a starred Custom quiz clears the star; unstarring deletes the configuration. A starred Custom quiz stores its title, constraints and lightweight stats (attempts, best score on 10, last session) and opens on a preparation screen with `Lancer` and a switch to edit parameters.

The **Favorites** page has separate sections for starred Topics and starred Custom quizzes, and its build button opens `/custom-quiz/create`. The user menu also links to `/custom-quiz`: it resumes the active Custom quiz when one exists, otherwise it opens the builder. The session screen links to `/custom-quiz/create` so a new Custom quiz can start without finishing the current one. Opening `/custom-quiz/create` keeps the active session untouched; launching the new Custom quiz replaces it. Starring a Topic lets the learner filter the Section list by Favorites and status; fixed Topic quizzes are not starred individually because the Topic favorite covers them.

A fixed Topic Quiz has the length and difficulty authored by its content. A switch on its start screen enables Custom quiz mode, where length and difficulty can be edited and the quiz marks itself as not validating the Topic; disabling the switch returns to the authored settings. Custom quizzes never validate a Topic, change its best score, or contribute to its Awards or streak. They do share the per-Question spaced-repetition state and Review items with every other entry point.

The shared spaced-repetition state is read and updated by the per-Topic Quiz, Section quiz, Mixed quiz, Review, Custom quiz and virtual representation collection Quiz. A wrong first attempt records or updates the **Review item** snapshot for that Question; correct and wrong answers advance or reset the same fixed-interval schedule. `/review` hosts due Review items and the Mixed quiz and replaces the old quizzes page.

**Awards** are earned per Topic from the first-try correct streak in the fixed Topic Quiz: Bronze at 10, Silver at 20, Gold at 30 and Platinum at 50. A wrong first attempt resets that Topic's streak. Only fixed Topic Quiz answers count.

Pinned questions are removed from the model, routes, interface and glossary because Review covers difficult Questions. Stale Custom quiz configurations have no repair state until a concrete case appears; builder and start validation only.

## Considered options

- **Store every Custom quiz configuration and keep a quiz history**: the learner would manage two storage concepts and history adds no practice value. Rejected.
- **Let Custom quizzes validate Topics**: a learner could farm Topic completion, best scores and Awards with easier settings. Rejected.
- **Keep pinned questions beside Review items**: two overlapping lists of difficult Questions without a distinct job. Rejected.

## Consequences

- User data stores Favorites (starred Topics and Custom quizzes) and lightweight Custom quiz stats. Export and import include them.
- Custom quiz sessions share SRS and create Review items, while Topic completion, best scores and Awards stay tied to fixed Topic Quizzes.
- Storage schema changes during v3 development reset local data; migrations become mandatory once the user data format is stable.
