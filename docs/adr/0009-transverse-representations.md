# Representations are transverse; collections are virtual

Representation teaching is spread across the curriculum instead of living in dedicated Notation subtopics. A Topic tutorial introduces the surfaces useful for its notion: pitch on the piano keyboard and note grid in the notes Topics, rhythmic values on the note grid in the rhythm Topics, and staff reading or writing across the relevant Topics. A Step can declare several Representations shown together and synchronized; the content decides the set, the learner does not compose it in a Tutorial or Quiz.

A virtual `Representations` branch at the end of the tree gathers these tagged lessons per surface: `Sheet music`, `Piano keyboard`, `Note grid`, later chromatic circle and fretboard. Each virtual surface presents a coherent tutorial of its own built from the tagged Steps. Nothing is duplicated; entries point to source content and progress is derived. `Sheet music` topics alternate reading and writing; other surfaces alternate reading and manipulation.

Only Explore activities let the learner compose Representations freely (add or remove oscillators, show waveform, spectrum or spectrogram, switch the surface).

This extends ADR 0004: Staff notation remains optional outside notation-dependent activities, and the non-blocking Notation nudge still links to the note-reading lesson.

## Considered options

- **Dedicated Notation subtopic under every Topic** (earlier round): fragments the tree and suggests notation is a separate subject rather than a representation of the concept being learned. Rejected.
- **Free multi-representation toggles for the learner everywhere**: turns quizzes and tutorials into configuration screens and hides the pedagogical sequence. Rejected.

## Consequences

- Content tags Steps and activities by Representation so virtual collections and the contextual help button can find them.
- A Representation lesson opens as one dedicated tutorial sequence, not as a jump between unrelated Topic tutorials.
