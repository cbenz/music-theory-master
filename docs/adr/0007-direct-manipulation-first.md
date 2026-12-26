# Direct manipulation is the core pedagogy

_Status: amended by ADR 0012 (Question generation from Generators and Question templates)._

Every Tutorial concept is experienced through direct manipulation before being named or tested where a relevant manipulation exists. A Step is a notebook-like flow of text blocks, non-interactive illustrations with their own rendering parameters and interactive blocks. An interactive block lets the learner vary the notion itself: a pitch, a duration, a frequency delta, an envelope, a note on a staff.

A Step may declare at most one optional checkpoint: an action on the interactive block and/or one Question authored for that Step. A Mini-quiz therefore appears right after the manipulation it tests, never drawn randomly from the Topic Question pool. When no relevant manipulation exists for the Step's source problem, the content links to another Tutorial instead of inventing a mismatch.

A Step can gate `Next` on its checkpoint; a discreet `Skip` remains available on every gated Step so the learner is never stuck. A passed Step shows its selected answer on revisit; a skipped Step stays skipped with no answer selected and `Next` disabled.

## Considered options

- **Text-first tutorial with a quiz at the end**: rejects the exploratory gesture that makes pitch, duration and interference tangible. Rejected.
- **Explore-only manipulation**: keeps tutorials passive and makes direct manipulation an optional detour. Rejected.
- **Forced manipulation on every Step**: produces mismatched instructions when no meaningful gesture exists for the notion. Rejected; link to another Tutorial instead.

## Consequences

- The main tutorial content mixes interactive blocks with text and illustrations, with keyboard, pointer and touch input.
- A representation shown in a Tutorial is first manipulated or observed and only then named.
- Step checkpoints do not count in Progress, SRS, score or Awards; they gate navigation and keep their answer state on revisit.
