# Stable routing and information architecture for v3

_Status: accepted. Supersedes the guided path, top-level `Tutorials` / `Quizzes` entries and Topic-owned Explore activities of ADR 0008 (Sections, Topics and mixed Activities)._

The home at `/` is the list of collapsible Section cards with their ordered Topics and three calls to action, in this order:

1. **Suivre le prochain tutoriel** opens the first Topic in display order whose Tutorial is not completed, skipped Steps included.
2. **Faire un nouveau quiz** opens the first Topic whose Tutorial is completed and whose Quiz has never been attempted. When every eligible Quiz has been attempted, it opens `/review` instead of dead-ending.
3. **Réviser les acquis** opens `/review` with due Review items and the Mixed quiz.

Each Section and Topic has its own page. Tutorial, Quiz and Section quiz are suffixes of the owner's route:

- `/sections/[sectionId]` and `/sections/[sectionId]/quiz`
- `/topics/[topicId]`, `/topics/[topicId]/tutorial` and `/topics/[topicId]/quiz`
- `/explore/[activityId]`
- `/review`, `/favorites`, `/custom-quiz`, `/custom-quiz/create`, `/settings`, `/about`

The old `/tutorials/*`, `/quizzes/*`, `/pinned` routes and the pseudo-route for representation collections are removed. There is no `/history` route. Representation collections open as virtual Topics under `/topics/...` inside a real `Representations` Section.

The top bar keeps the logo linking to `/`, the language dropdown and a user menu with Favoris, À revoir, Quiz personnalisé and Réglages only. `/custom-quiz` resumes the active Custom quiz or opens the builder when none is active, while `/custom-quiz/create` always opens a fresh builder and keeps the active session resumable. Back controls sit above breadcrumbs on every inner page and use the `?highlight=` query parameter to expand, highlight and scroll to the owning Topic.

Explore activities belong to Sections only and appear in a dropdown on the Section row and page. They stay accessible without prerequisites and are tracked only as visited. Topics no longer own Explore activities.

The model removes the guided path, curated ordering, difficulty levels, dependency fields and tags or facets. Display order is the array order of Sections and Topics. Status vocabulary stays `not-started`, `in-progress` and `done`, using the tree labels.

## Considered options

- **Keep `/tutorials` as the guided home and `/quizzes` as the mixed queue**: the root and the logo would still disagree about the home, and the guided path would keep a second ordering beside array order. Rejected.
- **Expose representation collections as a separate route prefix**: leaks an implementation concept into URLs. Rejected.
- **Keep Explore on Topics**: clutters Topic pages with launchers unrelated to the Topic's Activity. Rejected.

## Consequences

- Route guards and tests use the v3 route table; old routes are removed rather than aliased.
- Every page can build a back path from its owner Section or Topic and highlight the target row.
- Navigation labels and breadcrumbs are localized through Paraglide; URLs stay English without a locale prefix (ADR 0006).
