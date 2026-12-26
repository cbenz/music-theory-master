# Representations are transverse; collections are virtual

_Status: amended by ADR 0012 (Question generation from Generators and Question templates) and ADR 0013 (Representation and Answer control architecture)._

Representation teaching is spread across the curriculum instead of living in dedicated Notation subtopics. A Topic tutorial introduces the surfaces useful for its notion: pitch on the piano keyboard and piano roll in the notes Topics, rhythmic values on the piano roll in the rhythm Topics, and staff reading or writing across the relevant Topics. A Step can declare several Representations shown together and synchronized; the content decides the useful set and avoids pointless triple representations. Only an Explore lets the learner compose Representations freely.

A `Representations` Section in the tree holds virtual Topics per surface: `Sheet music`, `Piano keyboard`, `Piano roll`, later chromatic circle and fretboard. Each virtual Topic gathers tagged Representation lessons and notation activities by surface. Nothing is duplicated; entries point to source content and progress is derived. `Sheet music` topics alternate reading and writing; other surfaces alternate reading and manipulation. Each collection offers its own Quiz over the Questions of all source Topics tagged with that Representation, shares the per-Question spaced-repetition schedule and keeps no separate completion obligation or stored score. Representation collections are outside the Mixed quiz queue.

The name Note grid is replaced by Piano roll everywhere; the piano roll is reserved for pitch-by-time displays and single-note answers use the note picker.

Representation components are passive views; Answer controls own selection and validation through a domain compatibility matrix (ADR 0013).

This extends ADR 0004: Staff notation remains optional outside notation-dependent activities, and the non-blocking Notation nudge is a `?` icon with a popover linking to the note-reading lesson.

## Considered options

- **Dedicated Notation subtopic under every Topic** (earlier round): fragments the tree and suggests notation is a separate subject rather than a representation of the concept being learned. Rejected.
- **Free multi-representation toggles for the learner everywhere**: turns quizzes and tutorials into configuration screens and hides the pedagogical sequence. Rejected.

## Consequences

- Content tags Steps and Questions by Representation so virtual Topics and the contextual help button can find them.
- A Representation lesson opens inside its virtual Topic and points back to the source Topic content.
- Collection Quizzes reuse the shared schedule and never create a separate completion obligation or stored score.
