# One spaced-repetition state per Question shared across quiz entry points

_Status: amended by ADR 0014 (Custom quizzes and Favorites)._

A **Question** has a single spaced-repetition schedule, shared by every place it can be answered: the per-Topic **Quiz**, a **Section quiz**, the **Mixed quiz**, **Review**, a **Custom quiz**, and a virtual representation collection **Quiz**. A wrong first attempt creates or updates the **Review item** snapshot for that Question; correct and wrong answers advance or reset the same fixed-interval schedule. A per-Topic Quiz prioritises due or fragile Questions without keeping a separate schedule. **Progress** still stores per-Topic quiz stats (attempts, successes, recent sessions, best score), which are independent of the shared Question schedule.

The Review page at `/review` hosts due Review items and the Mixed quiz, replacing the old quizzes page. Custom quizzes share the same schedule and create Review items, but never validate a Topic, change its best score or contribute to its Awards or streak.

## Considered options

- **Separate schedule per Quiz or Topic**: answering the same Question in a mixed quiz and in its Topic quiz would produce two conflicting due dates. Rejected.
- **Schedule only Review items created by missed answers**: a question answered correctly in a mixed quiz would never be rescheduled, and the per-Topic Quiz could not use due-state ordering. Rejected.
- **Independent deck per Topic**: duplicates the same Question in several decks when it is practised through a Section quiz or a virtual representation Quiz. Rejected.

## Consequences

- User data stores per-Question spaced-repetition state in addition to Review item snapshots; export/import and schema migration must carry it.
- All Quiz entry points share one progress truth for scheduling, while Topic scores and session history remain per Topic Activity.
- Virtual representation collection quizzes and Custom quizzes reuse the same schedule and never create a separate completion obligation or stored score.
