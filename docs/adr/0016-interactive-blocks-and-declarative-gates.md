# Interactive blocks and declarative manipulation gates

_Status: accepted. Amends ADR 0007 (Direct manipulation is the core pedagogy)._

A **Tutorial Step** carries **interactive blocks** that let the learner manipulate a notion directly. Each interactive block emits normalized observations (played or visited note, pitch class, octave match, movement distance) to the Step checkpoint. The term `Playground` and `challenge` are avoided; the glossary says **Interactive block**.

**Manipulation gates stay data.** `ManipulationGate` gains declarative predicates evaluated by one shared domain evaluator instead of arbitrary callbacks or per-component hardcoding: existing `requiredNotes`, `minDistinctNotes` and `minInteractions`, plus `pitchClassCount`, `octaveMatch`, `minOctaves` and `minSemitoneDistance`. Catalog validation checks that each gate is applicable to the block kinds present in its Step. Content remains serializable for validation and snapshots.

**Shared slider primitive.** Tutorial sliders share the `shadcn-svelte` slider primitive and block layout. `FrequencyNoteSlider` remains a continuous Hz slider with snapping; the new pitch-class slider is a 12-position slider from C4 to B4 that plays its note on each change. The two blocks stay separate thin wrappers around the shared control.

**First topic using these blocks.** The **Hauteur des notes** Topic opens the Notes Section with five Steps: a 12-pitch-class slider, an octave-match pair of sliders, a multi-octave keyboard without note names, a no-timeline multi-octave piano roll, and a clef-less single-line staff with a movable whole note and up/down buttons. Their checkpoints are: visit all 12 pitch classes, match the same pitch class an octave above, play 5 distinct notes across 2 octaves (keyboard), play 5 distinct notes across 2 octaves (piano roll), and move the staff note by at least a fifth in either direction.

## Considered options

- **Hardcode checkpoint logic in `Tutorial.svelte` per block kind**: simpler locally but spreads gate semantics across UI components. Rejected.
- **Allow arbitrary gate expressions in content**: powerful but not safely serializable or validatable. Rejected.
- **Force FrequencyNoteSlider and the pitch-class slider into one component**: their frequency and pitch-class semantics differ. Rejected; only the primitive and layout are shared.

## Consequences

- New interactive block kinds live under the tutorial blocks and phone their observations into a shared gate evaluator.
- Tests cover gate evaluation and catalog validation per block kind in the domain layer, and each interactive block wire-up in component tests.
