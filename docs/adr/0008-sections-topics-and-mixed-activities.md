# Sections, Topics and mixed Activities

The tree has two kinds of nodes. A **Section** groups content (Sound & acoustics, Notes, Rhythm & meter, Intervals, Scales & keys, Chords, Harmony & progressions); a **Topic** is a leaf learning concept (Note names, Note length). Sections may nest, carry Explore activities, and carry an optional **Section quiz** covering the Question pools of all descendant Topics.

A **Topic** carries one mixed **Activity** with two modes, Tutorial and Quiz, sharing one **Question pool**. The Tutorial's Mini-quizzes reuse a subset of that pool; the Quiz is the scored session. The learner chooses the mode from the Topic, so the tree shows one learning concept instead of a long list of separate tutorials and quizzes. The Topic also carries zero or more Explore activities.

This replaces the tagged-union Activity model and the Level/Series model of ADR 0001. Difficulty is expressed by the curated order of the global tutorial path and by question parameters, not by per-topic Levels. Old topic quizzes become Section quizzes on the grouping node that already held them.

## Considered options

- **Separate Tutorial and Quiz nodes in the tree** (ADR 0001): doubles the number of entries per concept and makes the tree unreadable at the scale of the planned curriculum. Rejected.
- **Level and Series ordinals within a Topic**: no longer needed when a Topic has one Tutorial and one Quiz; the global path carries cross-topic ordering. Rejected.

## Consequences

- Progress is recorded per Topic with separate tutorial state and quiz stats; a Topic is done when both modes are done.
- Skill is no longer a single enum on a Quiz activity: Question-level perception (`read`/`hear`) and production (`name`/`play`/`sing`/`write`) facets carry what the learner practises; verbs such as identify, compare, construct and fix are question formats, not skill axes.
- The two top-level entries are named `Tutorials` and `Quizzes` (FR `Tutoriels` / `Quiz`), after what they contain; `/tutorials` holds the guided path, `/quizzes` the mixed SRS queue.
- Content authoring must keep each Topic focused on one concept so that its single Tutorial and Quiz stay coherent.
