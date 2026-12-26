# Representation and Answer control architecture

_Status: accepted. Amends ADR 0009 (Representations are transverse; collections are virtual) and extends ADR 0004 (Staff notation is an optional representation)._

**Representation** components are passive views. PianoKeyboard, PianoRoll, staff notation, note names, solfège and other surfaces expose `readonly` and `disabled` props and render the musical object without owning selection or validation logic.

**Answer controls** own selection semantics and validation around a chosen Representation. A Question carries its own Answer control, such as NoteSelector with note buttons or ChordSelector with a keyboard or staff. The control renders one compatible Representation component through a single compatibility matrix in the domain and may self-validate or expose a validate action. Invalid combinations fail catalog validation and tests.

One shared PianoKeyboard, one PianoRoll, one NoteSelector and one ChordSelector are used everywhere. A visual bench and component tests cover their variants so drift is caught before release. NotePicker handles single-note selection with note-name and accidental buttons; the PianoRoll is reserved for pitch-by-time displays. The name Note grid is removed in favour of Piano roll. Black-key labels include accidentals.

Content chooses the useful Representation set for a Step or Question, avoiding pointless triple representations. Only an Explore lets the learner compose Representations freely, with a simple selector where choice is offered. Audio-only is a valid input Representation, never a required output; audio prompts gate the Answer control until playback finishes.

Representation collections remain virtual Topics inside a real `Representations` Section. Their classes derive from source content; entries point to source content, progress is derived, and they keep no separate completion obligation or stored score. Within `Sheet music`, topics alternate reading and writing; within other collections they alternate reading and manipulation. Each collection offers its own Quiz over Questions of source Topics tagged with that Representation, sharing the per-Question spaced-repetition state and staying outside the Mixed quiz queue.

The Notation nudge is a `?` icon with a popover and a link to the note-reading lesson. Staff notation remains optional outside notation-dependent activities.

## Considered options

- **Let each screen own its own selector or keyboard**: produced duplicated components with divergent behaviour and visuals. Rejected.
- **Put selection logic in the Representation component**: mixes rendering with answer semantics and prevents reuse across Answer controls. Rejected.
- **Let the learner toggle Representations in Tutorials and Quizzes**: turns learning screens into configuration screens and can make an answer impossible to express. Rejected.

## Consequences

- The domain compatibility matrix is the single source of compatibility between Question, Representation and Answer control.
- The visual bench is the place to inspect variants; component tests assert rendering and wiring, and E2E stays limited to browser geometry, canvas and audio timing.
- Content tags Steps and Questions by Representation so virtual Topics and the contextual lesson link can find them.
