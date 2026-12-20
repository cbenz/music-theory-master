# Research: existing personal projects inventory

Date: 2026-12-20 — Status: exploration of what can be carried over into
Music Theory Master.

Three predecessor projects are in scope (all SvelteKit 5 + TypeScript +
Tailwind, `tonal` dependency in common, no tests in any of them except the
Ear Pro state machine history). Their working trees are currently dirty; the
inventory below is based on the files present on disk.

## music-theory-assistant

Routes: `/sound`, `/notes`, `/scales`, `/chords` (plus detail routes
`/scales/[scaleTypeSlug]`, `/chords/[chordTypeSymbol]`).

What exists:

- **Sound** page: frequency/tapping experiment (`ImpulsionsTapper`), one and
  two oscillators to hear interference, takeaway "frequency and its double
  sound harmonious".
- **Notes** page: pitch/octave explanation, `PitchModel` that maps a
  frequency to a note name over a chromatic range (with epsilon tolerance),
  chromatic circle, notes line, audio playback highlight sync. Sections for
  duration/loudness/timbre are placeholders.
- **Scales** page: scale explorer. Root note selector, categories (`common`:
  major, harmonic/melodic/harmonic minor, augmented, diminished; `blues`,
  `indian` (raga), `pentatonic`, `other`), scale cards generated from
  `ScaleType.all()` (Tonal), playback of the scale with `scale-utils`.
- **Chords** page: chord explorer. Root note selector, categories (`common`:
  M, m, aug, dim, 7, maj7, m7; `other`), chord cards from
  `ChordType.all()` / `Chord.getChord`, playback.
- URL state: `/scales/[scaleTypeSlug]?root_note=...`,
  `/chords/[chordTypeSymbol]?root_note=...` (query param names were later
  standardised to short snake_case in the explorer project).

Quiz ideas written in its `README.md` (not implemented):

- "What scale is it?"
- "Fix the scale so that it is a {e.g. major} scale"
- "What chord is it?"
- "Fix the chord so that it is a {e.g. C7} chord"
- "Create all the chord inversions of this chord"

Rhythm explorer spec in its `docs` (not implemented):

- Represent a rhythmic pattern (ABC notation, e.g. `c8 c8` = rectangle split
  in two halves; `c8. c16` = 3/4 and 1/4) in several visualizations: music
  notation and piano roll.

## ear-pro-2000

Exercise engine with a registry and an explicit question model:

- `ExerciseSpec`: id, title, `ConfigComponent`, `createQuestion`,
  optional `HelperComponent`.
- `QuestionSpec`: `statement` (typed, e.g. two notes), `answer`
  (`expectedValue`, `type`, `userValue`), `isStatementConsumed`.
- `ExerciseMachine`: states Configuring → CreatingQuestion → ShowingQuestion
  → ShowingResult → ShowingStats (XState in the latest commit; state-machine
  module is partly deleted in the dirty tree). Config has
  `maxQuestionCount` (default 10); score counts valid/invalid answers.
- Answer types present: `yes-or-no`, `higher-or-lower`.
- Statement type present: `2-notes` (note1, note2).

Exercises implemented:

- **Are notes equal?** — plays two notes from a chosen scale, yes/no answer.
  Config: scale name (`C major`, `C chromatic`).
- **Higher or lower?** — plays two distinct notes from a scale, answer
  higher/lower. Config: scale name.

Ideas in its `README.md` (not implemented):

- Play 2 notes, ask whether they are equal.
- Play N notes sequentially, ask which is highest/lowest.
- Play N notes simultaneously, ask how many notes there were.

## music-theory-explorer

Currently a mostly empty shell plus a sheet-music library spike:

- `/tests/sheet-music-libs/{abcjs,vexflow,osmd,verovio}`: four renderers
  behind a common interface (`renderer-props.ts`), all wired for per-note
  hover, click-to-play, and playback highlight.
- `src/lib/sheet-music/`: ABC generation, MusicXML generation, note/audio
  helpers, renderer components.
- `docs/research/sheet-music-libs.md`: full comparison (interactivity,
  bundle size, per-note mapping, engraving quality).
- `docs/features/scale-explorer.md`: functional spec for a scale explorer
  with several visualizations (sheet music, intervals, piano keyboard),
  cross-visualization hover/playback highlight, selectable scale or custom
  intervals, degrees/key mode, playback speed, stop on click.
- `docs/functional-specs.md`: diatonic vs chromatic harmony setting,
  enharmonic simplification global setting, sidebar navigation, shareable
  URLs, responsive desktop/mobile.
- `docs/technical-specs.md`: Svelte 5/SvelteKit/TS/Tailwind/shadcn-svelte,
  human-readable plural URLs with path identifiers and short snake_case query
  params, global settings in local storage, sheet music via OSMD or VexFlow.

The idea note also credits the explorer with scales, chords, intervals,
diatonic/chromatic harmony, built on Svelte 5 / Tonal / OSMD / abcjs (the
feature code itself is not in this checkout beyond the spike and specs).

## Reusable pieces across the three

| Piece | Source | Notes |
| --- | --- | --- |
| Sheet-music rendering with per-note interaction | explorer | four candidates benchmarked; choice still open |
| Exercise/question/score engine | ear-pro-2000 | statement/answer/config shape is a good seed |
| Scale/chord catalogs and playback | assistant | categories and cards already shaped |
| Frequency → note mapping | assistant (`PitchModel`) | useful for tuning/mic work later |
| Audio player (Tone / smplr) | assistant / ear-pro | different libs; pick one in the new app |
| Sound/physics explainers (frequency, interference) | assistant `/sound` | good "Cours" interactive blocks later |
| Rhythm explorer spec | assistant docs | ready to reimplement |
| URL/UX conventions | explorer docs | plural routes, English identifiers, local storage settings |

## Explicitly out of scope for this app

Per the project idea note: `melody-master-3000`,
`transcription/transcrinote`, `video-to-sheet-music`, `piano-videos`,
`osmd-editor`, `composer_timeline`, `mypkb`.
