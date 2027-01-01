# Question generation from Generators and Question templates

_Status: accepted. Supersedes the `compare` Question format, the Mini-quiz reuse of the Topic Question pool and the Skill / level wording of ADR 0008, and complements ADR 0007 (Direct manipulation is the core pedagogy)._

Reference content moves from the generated JSON to per-Topic TypeScript modules outside runtime sources, composed from **Generators** and **Question templates**. The old JSON stays only as a draft source and inspiration.

A **Generator** is a constrained producer of musical objects: notes, intervals, chords, durations, frequencies. Each accepts constraints that narrow the generated subset, for example only augmented and diminished chords, or only major and seventh chords. A **Question template** composes one Generator with a Question format, Perception, Production, difficulty, allowed Representations and Answer controls. A **Question** is an instance of a template with concrete parameter values and a chosen Representation.

The classification axes are:

- **Question format**: `identify`, `discriminate`, `construct`, `fix`. `compare` is removed; `discriminate` designates the object satisfying a predicate among N presented candidates, with uniqueness guaranteed by the Generator, and absorbs ordering comparisons such as choosing the highest note.
- **Perception**: `read` or `hear`.
- **Production**: `name`, `designate`, `play`, `sing` or `write`. `write` applies to Sheet music; for other Representations the response is called manipulation.

Generation chooses the musical object, a coherent classification, a Representation from the allowed set and an Answer control compatible with that Question at session initialisation. Classification axes are optional builder constraints: by default every coherent combination is allowed. Difficulty is authored explicitly. The readable type label shown in the recap derives from object, Perception, Production and format; the Question card no longer repeats it above the prompt.

A **Step** is an ordered flow of text blocks, non-interactive illustrations with their own rendering parameters and interactive blocks. A Step may declare at most one optional checkpoint: an action on the interactive block and/or one Question authored for that Step. Step Questions are never drawn randomly from the Topic Question pool. When no relevant manipulation or Question fits the Step, the content links to another Tutorial instead of inventing a mismatch. A passed Step shows its selected answer on revisit; a skipped Step stays skipped with no answer selected and `Next` disabled. A Tutorial completes once every Step has been reached, skipped Steps included. Step checkpoints do not count in Progress, SRS, score or Awards.

A Quiz session draws its Questions at start from the pool without duplicates, including non-consecutive ones, validates pool sufficiency, fixes a seed and persists its active state for reload. The first attempt is authoritative for score and SRS; after an incorrect first attempt the correction is shown and retry remains possible while `Suivant` stays enabled. Score is displayed on 10. Hints reduce that Question's score. Audio-only is valid as input but never required as output: audio prompts gate the Answer control until playback has been consumed, except note dictations, which stay editable before listening (ADR 0019), and multi-note prompts offer per-note playback plus replay-all, except dictation prompts where whole-sequence replay only is specified by ADR 0019.

## Considered options

- **Keep fixed Question lists in JSON**: cannot express constraints, classification or compatible Answer controls, and leaves unvalidated generated content authoritative. Rejected.
- **Draw Mini-quiz Questions from the Topic pool**: the checkpoint would not follow what the Step just taught. Rejected.
- **Keep `compare` as a fifth format**: ordering comparisons are a special case of discriminate. Rejected.
- **Let the generator pick any Representation and Answer control**: produces impossible or incoherent combinations. Rejected; compatibility is validated in the domain.

## Consequences

- Content validation includes schema checks, Generator constraint checks, classification coherence and snapshot tests of generated Questions; a preview bench shows variants.
- Authoring proceeds one Topic at a time and locks each validated Topic with tests and snapshots before moving on.
- Question instantiation and session creation are part of the public domain API used by the domain tests.
