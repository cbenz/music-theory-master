# Sections, Topics and mixed Activities

_Status: partially superseded by ADR 0011 (routing and information architecture), ADR 0012 (Question generation from Generators and Question templates), ADR 0013 (Representation and Answer control architecture) and ADR 0014 (Custom quizzes and Favorites)._

The tree has two kinds of nodes. A **Section** groups content (Sound & acoustics, Notes, Rhythm & meter, Intervals, Scales & keys, Chords, Harmony & progressions); a **Topic** is a leaf learning concept (Note names, Note length). Sections may nest, carry zero or more Explore activities, and carry an optional **Section quiz** covering the Question pools of all descendant Topics.

A **Topic** carries one mixed **Activity** with two modes, Tutorial and Quiz, sharing one **Question pool**. The Tutorial's Step checkpoints are Questions authored for their Step rather than drawn from the pool; the Quiz is the scored session. The learner chooses the mode from the Topic, so the tree shows one learning concept instead of a long list of separate tutorials and quizzes. Topics carry no Explore activities; Explore belongs to Sections only.

This replaces the tagged-union Activity model and the Level/Series model of ADR 0001. There is no guided path, curated cross-Topic ordering, difficulty level, dependency field or tag/facet; display order is the array order of Sections and Topics, and difficulty is authored on Question templates. Old topic quizzes become Section quizzes on the grouping node that already held them.

## Considered options

- **Separate Tutorial and Quiz nodes in the tree** (ADR 0001): doubles the number of entries per concept and makes the tree unreadable at the scale of the planned curriculum. Rejected.
- **Level and Series ordinals within a Topic**: no longer needed when a Topic has one Tutorial and one Quiz. Rejected.

## Consequences

- Progress is recorded per Topic with separate tutorial state and quiz stats; a Topic is done when both modes are done at least once, skipped Steps included for the Tutorial.
- Skill is no longer a single enum on a Quiz activity: Question-level Perception (`read`/`hear`) and Production (`name`/`designate`/`play`/`sing`/`write`) facets carry what the learner practises, and formats are `identify`, `discriminate`, `construct` and `fix` (ADR 0012).
- The v3 routing and navigation replace the old top-level `Tutorials` and `Quizzes` entries: the home is at `/`, the Section and Topic pages own their Tutorial and Quiz routes, and the user menu holds Favoris, À revoir and Réglages (ADR 0011).
- Content authoring must keep each Topic focused on one concept so that its single Tutorial and Quiz stay coherent.
