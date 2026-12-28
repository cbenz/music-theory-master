# Selectors, Builders and object capabilities

_Status: accepted. Amends ADR 0013 (Representation and Answer control architecture)._

**Pitch classes and pitched objects.** A **Pitch class** is a note name with its accidental, without octave. A **Selector** is an Answer control UI that picks one or more components at pitch-class level without octave: NoteSelector (letter and/or accidental), IntervalSelector (number and/or quality), ChordSelector (root pitch class and/or quality, or a subset of those components depending on the Question). A **Builder** is an Answer control UI that constructs a complete pitched object with its octave: NoteBuilder, IntervalBuilder, ChordBuilder. Octaves are chosen on a construction Representation, never through a numeric input. A chord without octave is a **Chord symbol** (root pitch class + quality); `unpitched` stays reserved for Rhythm mode, where pitch is ignored.

**Answer controls no longer use the piano roll.** Selectors are button surfaces. `piano-roll` is removed from `chord-selector` in the compatibility matrix and `ChordSelector` drops its PianoRoll branch; a Custom quiz that combines a chord Generator with `piano-roll` is invalid. The piano roll keeps a no-timeline pitch-picker mode for Builders and tutorial interactive blocks: each displayed row is a full-width virtual event, selection uses `selectedIds` / `highlightedIds` and `onNoteSelect`, several octaves scroll vertically, and the caller enforces the number of selectable notes (1 for NoteBuilder and tutorial playgrounds, 2 for IntervalBuilder, N for ChordBuilder). The piano roll itself stays passive on cardinality.

**Simple prompt controls.** Choice and numeric prompts are modelled as Answer controls too: `choice-selector` for single-choice answers (including presented-candidate discrimination, note relations and auditory comparisons) and `number-input` for numeric answers. Question templates must declare a non-empty Answer control list consistent with their format and Representations; the compatibility matrix is never bypassed by an empty list.

**Construction Representations.** Builders construct objects on the `keyboard` and the no-timeline `piano-roll` first. Staff construction for Builders is deferred for touch and technical reasons; `NoteBuilder` may add it later, and `IntervalBuilder` / `ChordBuilder` stay on keyboard and piano roll in this iteration. `staff` still hides its clef through `clef: 'none'` and `mode: 'rhythm'`.

**Object capabilities.** A domain `OBJECT_PROPERTIES` registry describes each Generator kind (`note`, `interval`, `chord`, `duration`, `frequency`) instead of hardcoding predicates in question generation. Properties include:

- `comparable`: ordered axes and predicates. `note` and `frequency` compare by pitch (`highest` / `lowest`); `interval` by size (`largest` / `smallest`); `duration` by length (`longest` / `shortest`); `chord` is not comparable as an object.
- `invertible`: intervals and chords can be inverted or transformed, while a note stays a note.
- `nameable`: can be identified or named.
- `selectable`: can be answered through a Selector at pitch-class level.
- `buildable`: can be constructed as a pitched object through a Builder.
- `fixable`: can be corrected through the `fix` Question format.

Template validation and question generation derive allowed predicates, formats and answer controls from this registry. The bench computes its compatibility and property matrices live from the registries; cells that are not implemented yet are shown as `TODO` or left empty.

## Considered options

- **Call pitch-class objects `unpitched`**: collides with Rhythm mode, where sound has no pitch. Rejected; use **Pitch class** and **Chord symbol**.
- **Ask octaves through a numeric input in Builders**: poor manipulation and breaks direct manipulation. Rejected; octaves come from the construction Representation.
- **Keep `piano-roll` in `ChordSelector`**: mixes a pitch-time surface with a pitch-class answer control. Rejected.
- **Keep `highest` / `lowest` on chords**: a chord has no single ordering without a chosen voicing or root. Rejected.
- **Hardcode the matrices in the bench**: drifts from the domain registries. Rejected; the bench imports the registries and renders them dynamically.

## Consequences

- `Answer control` is the Question's response contract, realised by a Selector or a Builder; the glossary defines both families and **Pitch class**.
- `NoteSelector`, `IntervalSelector`, `ChordSelector`, `NoteBuilder`, `IntervalBuilder` and `ChordBuilder` are separate shared components in the bench and in Question cards.
- The bench exposes the Answer control × Representation matrix and the Generator × Properties matrix from the domain source of truth.
