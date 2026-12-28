# Representation and Answer control architecture

_Status: accepted. Amends ADR 0009 (Representations are transverse; collections are virtual), extends ADR 0004 (Staff notation is an optional representation) and is refined by ADR 0015 (Selectors, Builders and object capabilities)._

**Representation** components are passive views. PianoKeyboard, PianoRoll, staff notation, note names, solfège and other surfaces expose `readonly` and `disabled` props and render the musical object without owning selection or validation logic.

**Answer controls** own selection semantics and validation around a chosen Representation. A Question carries its own Answer control, such as NoteSelector with note buttons or ChordSelector with a keyboard or staff. The control renders one compatible Representation component through a single compatibility matrix in the domain and may self-validate or expose a validate action. Invalid combinations fail catalog validation and tests.

**Amendment (piano roll editing and rhythm mode).** Representation components stay passive views, but expose three orthogonal capabilities: `disabled` makes the view inert and muted and blocks selection and editing; `selectable` lets the view emit selection intents when the caller supplies a callback; `editable` lets it emit create, move, resize and delete intents while the caller keeps ownership of the notes and applies or rejects each change. Drawing notes is manipulation, not validation: Answer controls still own answer semantics. The piano roll is split into a stateless `PianoRollViewer` (rows, ruler, events, selection/highlight rendering and pointer or keyboard intents) and a reactive `PianoRollEditor` controller (transient gesture state such as a bar being drawn or dragged, snapping, and change callbacks), composed by the public `PianoRoll` used by the bench, tutorial interactive blocks and Builders; Selectors are button-based and do not use the piano roll. A `mode` of `rhythm` collapses the piano roll to one row and the staff to one clef-less line; staff still accepts a `clef` value of `none` to hide the clef in pitched mode. `PianoKeyboard`, `PianoRoll` and `StaffNotation` replace `readonly` and `interactive` with `selectable` and `editable` (plus `disabled`); Answer controls lock answers with `disabled`.

**Amendment (selection rectangle and timeline-free event list).** `PianoRoll` and `StaffNotation` expose an opt-in `allowBoxSelect` capability: when `selectable` and enabled, dragging a rectangle over the background emits a bulk selection intent with the hit ids through `onSelectionChange`, or `onEventSelectionChange` for piano-roll events. A plain rectangle replaces the caller's selection and Shift adds to it; the caller still owns selection state, and existing single-selection callbacks remain available as a fallback. On an editable piano roll the rectangle takes precedence over drawing when started on a lane background, so callers enable it only when that gesture trade-off is intended. On `PianoRoll`, `showTimeline={false}` turns supplied events into a full-width event list without a ruler or time axis; selection then targets **Note events** through the event selection callbacks, while omitting `events` keeps the no-timeline pitch-row picker described in ADR 0015.

One shared PianoKeyboard, one PianoRoll, one NoteSelector and one ChordSelector are used everywhere. A visual bench and component tests cover their variants so drift is caught before release. Selectors handle pitch-class and component selection with buttons; the PianoRoll is reserved for pitch-by-time displays and pitch-row selection in Builders, and `piano-roll` is no longer compatible with `chord-selector`. The name Note grid is removed in favour of Piano roll. Black-key labels include accidentals.

Content chooses the useful Representation set for a Step or Question, avoiding pointless triple representations. Only an Explore lets the learner compose Representations freely, with a simple selector where choice is offered. Audio-only is a valid input Representation, never a required output; audio prompts gate the Answer control until playback finishes.

Representation collections remain virtual Topics inside a real `Representations` Section. Their classes derive from source content; entries point to source content, progress is derived, and they keep no separate completion obligation or stored score. Within `Sheet music`, topics alternate reading and writing; within other collections they alternate reading and manipulation. Each collection offers its own Quiz over Questions of source Topics tagged with that Representation, sharing the per-Question spaced-repetition state and staying outside the Mixed quiz queue.

The Notation nudge is a `?` icon with a popover and a link to the note-reading lesson. Staff notation remains optional outside notation-dependent activities.

## Considered options

- **Let each screen own its own selector or keyboard**: produced duplicated components with divergent behaviour and visuals. Rejected.
- **Put selection logic in the Representation component**: mixes rendering with answer semantics and prevents reuse across Answer controls. Rejected.
- **Let the learner toggle Representations in Tutorials and Quizzes**: turns learning screens into configuration screens and can make an answer impossible to express. Rejected.
- **Make box selection always-on**: conflicts with drawing on editable piano-roll lanes and breaks callers that only supply single-item selection callbacks. Rejected; opt-in capability with a bulk callback and single-item fallback.
- **Hide the timeline only by omitting events**: forces callers to discard event data to get a non-temporal layout. Rejected; `showTimeline={false}` keeps the events and changes only their presentation and selection target.

## Consequences

- The domain compatibility matrix is the single source of compatibility between Question, Representation and Answer control.
- The visual bench is the place to inspect variants; component tests assert rendering and wiring, and E2E stays limited to browser geometry, canvas and audio timing.
- Content tags Steps and Questions by Representation so virtual Topics and the contextual lesson link can find them.
- Box selection and timeline-free event lists stay controlled: Representation components emit selected ids and never own the selection state.
