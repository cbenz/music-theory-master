# Staff notation is an optional representation

_Extended by ADR 0009 (Representations are transverse; collections are virtual) and ADR 0013 (Representation and Answer control architecture)._

Reading staff notation is not a prerequisite for learning music in this app. Staff notation is one **Representation** among others (keyboard, piano roll, fretboard, waveform/spectrum, chromatic circle, scale degrees, solfège, audio only).

- An **Activity** declares its default and allowed **Representations**; only **Notation-dependent activities** (reading/writing staff) require staff.
- Every other **Activity** must offer at least one non-staff representation.
- A user setting can hide staff wherever it is optional.
- When staff is selected (as default or by the user) before the note-reading tutorial and its quizzes are completed, a non-blocking **Notation nudge** links to that tutorial.

## Considered options

- **Staff-first**: every exercise assumes reading notation. Rejected because it makes notation a gate to music practice and excludes learners who do not read music yet.

## Consequences

- Reading notes remains a first-class topic and is recommended, but never blocks the rest of the tree.
- The representation contract must expose a non-notation fallback for every non-notation activity.
