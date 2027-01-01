# Prototype report: melody difficulty as a terrain

This directory is a throwaway prototype. It answers one design question: how note dictation melodies could become harder over time without relying on length alone. No production generator, question template or dictation component was changed.

## Files and how to run

- `index.html` opens directly in a browser (self-contained, no build step). It contains the pure logic module under `<script id="terrain-module">` and a small page shell under `<script id="demo-shell">`.
- `run-demo.cjs` runs the same logic module from `index.html` in Node, prints the difficulty curve, fixed-length comparison, example melodies, piano roll rows and enharmony matrix, and checks the invariants. Run it from the repository root:

  ```sh
  node prototype/melody-complexity/run-demo.cjs
  ```

- This report summarises the formula, parameters, examples, limits and open decisions.

## Difficulty metric

A melody is a sequence of note events, one note per beat in this prototype to match the existing note dictation contract (`NOTE_DICTATION_TEMPO = 80`, one melody note per beat). The metric is computed from MIDI pitch and beat length, so it is independent of spelling policy.

Features:

| Feature | Raw measure |
| --- | --- |
| Length | total beats |
| Interval cost | mean cost of absolute semitone transitions: repeat 0, 1-2 st 0.12, 3-4 st 0.38, 5-6 st 0.62, 7 st 0.72, 8-9 st 0.88, 10+ st 1.0 |
| Leaps | mean over transitions of leap size / 12 when the interval is above 2 semitones |
| Ambitus | highest MIDI minus lowest MIDI |
| Turns | direction changes divided by nonzero moves minus one |
| Chromatic load | black-key note ratio plus twice the out-of-scale note ratio |
| Repetition ease | ratio of repeated consecutive pitches |

Normalised terms, each clamped to 0..1:

- `lengthScore = (beats - 2) / 14`
- `intervalScore = meanIntervalCost / 0.45`
- `leapScore = leapWeight / 0.20`
- `ambitusScore = (ambitus - 2) / (registerSpan - 2)`, where `registerSpan = 12 * octaves - 1`
- `turnScore = turnRatio / 0.45`
- `chromaticScore = blackKeyRatio + 2 * outOfScaleRatio`
- `repeatEase = repeatRatio / 0.5`

Score:

```
100 * clamp(
  0.18 * lengthScore
+ 0.24 * intervalScore
+ 0.14 * leapScore
+ 0.16 * ambitusScore
+ 0.14 * turnScore
+ 0.14 * chromaticScore
- 0.05 * repeatEase,
  0, 1)
```

Repeated notes subtract up to 5 points because a plateau is easy to remember. The weights are a first guess; the prototype exposes the full breakdown to make them easy to argue about.

## Generator

The generator reads a target height `t = target / 100` and draws one melody by a constrained weighted random walk over the notes of the register:

- Length: auto uses 4 beats below target 18, 8 beats below target 62, 16 beats at or above 62. A fixed length of 4, 8 or 16 beats can be selected to isolate contour complexity from length.
- `maxLeap = round(2 + 9t)` semitones.
- `maxAmbitus = round(3 + (12 * octaves - 4) t)` semitones.
- Repeat probability `pRepeat` goes from 0.28 at target 0 to 0.05 at target 100.
- Direction persistence `pContinue` goes from 0.62 to 0.42, so easier melodies tend to be long smooth slopes and harder melodies turn more often.
- Maximum directional run goes from 3 (low), to 4 (middle), to 5 (high) moves.
- Candidate weights shift from mostly steps at low target to more thirds, fourths/fifths and wide leaps at high target.
- Each call tries up to 64 deterministic candidates (seeded RNG) and keeps the realistic candidate whose measured score is closest to the target.

Realism rules enforced on every retained melody:

1. One note per beat, inside the chosen register and inside the drawn scale.
2. No interval wider than an octave.
3. Leap recovery: after a leap of 4-6 semitones, the next move must be a step of at most 3 semitones in the opposite direction; after a leap of 7 semitones or more, it must be a step of at most 2 semitones in the opposite direction.
4. At most two identical notes in a row (plateau length 2).
5. At most five moves in the same direction (directional run length 5).
6. Melodies of 6 beats or more change direction at least once, so they contain a peak or valley.
7. The first and last notes land on a stable degree (1, 3 or 5 of the scale).
8. Generation is deterministic for a given seed, scale seed and options.

Detected terrain shapes are attached to each melody for display: plateau, gentle/moderate/steep slope up or down, leap, rise/fall, peak and valley.

## Example output

From `node prototype/melody-complexity/run-demo.cjs` with scale mode, melody seed 7, scale seed 3 (drawn scale: Ab major):

| Target | Measured | Beats | Mean interval | Notes | Shapes |
| --- | --- | --- | --- | --- | --- |
| 10 | 12.3 | 4 | 1.0 st | Eb4 Db4 C4 C4 | gentle slope down, plateau |
| 30 | 30.3 | 8 | 1.4 st | Eb4 F4 G4 Ab4 G4 F4 Eb4 Eb4 | gentle slope up, gentle slope down, plateau, peak |
| 50 | 48.7 | 8 | 1.9 st | C4 Db4 C4 C4 Db4 G4 F4 Eb4 | plateau, moderate slope up, gentle slope down, peak |
| 70 | 68.9 | 16 | 2.3 st | Eb4 F4 F4 Eb4 Db4 F4 Eb4 F4 G4 Db4 Eb4 Bb4 Ab4 G4 Ab4 Ab4 | short slopes, rise, fall, steep slopes, peak, valley |
| 90 | 88.1 | 16 | 3.7 st | C4 G4 F4 C4 Eb4 Bb4 Ab4 Bb4 Ab4 Eb4 F4 Bb4 G4 C4 Db4 Eb4 | leaps, steep slopes, peak, valley |

Fixed 8-beat comparison (same seed, target 10 to target 90) moves from 24.5 to 79.8 in scale mode, which confirms that length is not driving all the variation. In natural-note mode the same comparison moves from 19.2 to 66.9.

The run-demo checks 1056 generated melodies across modes, octave spans, lengths, targets and seeds, and all satisfy the realism rules.

## Scale variant and piano roll

To draw a scale, the prototype picks one of 12 major key signatures (C through F#/Db) and one of 6 modes (major, dorian, phrygian, lydian, mixolydian, aeolian). The pitch set is the key signature's diatonic set, and the mode decides the tonic, degree labels and stable start/end degrees. A seed makes the draw reproducible. Scale mode restricts melody notes to that set, while the answer piano roll shows 12 chromatic rows per octave, sorted from high MIDI to low MIDI. Scale notes are highlighted and non-scale chromatic rows remain visible. Natural mode keeps the C major baseline and shows 7 natural rows.

The 12-row display is the main reason to keep the pitch world separate from the pitch metric: a melody in Ab major may only use 7 pitch classes, but the learner still has to locate the right black or white row among 12.

## Enharmonic spelling and answer evaluation

Three spelling policies are exposed:

| Policy | Behaviour | Trade-off |
| --- | --- | --- |
| `sharp` | Canonical sharp names for all 12 pitch classes | Stable ids independent of key, but musically wrong in flat keys (A# instead of Bb in Ab major) |
| `flat` | Canonical flat names for all 12 pitch classes | Stable ids and natural in flat keys, but wrong in sharp keys (Gb instead of F# in F# major) |
| `key` | Diatonic scale notes spelled from the key signature; chromatic non-scale notes use sharps in sharp keys and C, flats in flat keys | Matches the drawn key on scale notes (F# major shows E#, not F), but ids depend on the key and non-scale chromatic spelling is a policy choice |

The prototype keeps `SpelledNote`-style ids of the form `name + octave` (`Eb4`, `F#4`, `E#4`), and computes the octave from the letter, accidental and MIDI so `E#4` stays MIDI 65 in octave 4. One row per sounding pitch means clicking the E# row in F# major yields the id `E#4`.

Three evaluation strategies are compared in the demo:

| Strategy | Same spelling | Enharmonic respelling (Bb vs A#) | Wrong octave |
| --- | --- | --- | --- |
| Strict spelling id | accept | reject | reject |
| Sounding pitch + octave (MIDI) | accept | accept | reject |
| Pitch class only | accept | accept | accept |

Recommendation:

- Display with key-aware spelling so the 12 rows read correctly in the drawn key.
- Evaluate the answer on sounding pitch and octave (MIDI sequence), ignoring enharmonic spelling. Note dictation on a piano roll asks for the sounding pitch and register; it is not a spelling question. This also keeps correctness independent of the display policy.
- Pitch-class-only evaluation is too permissive here because the octave is part of a piano roll answer. It would fit a selector-style question that explicitly ignores register.
- If a future staff-writing question assesses orthography, evaluate spelling there against the key context; do not make the dictation evaluator strict about spelling.

The current production `evaluateNoteDictation` compares spelled ids exactly (`expected.every(id === actual[index])`). Moving to key-aware display without changing evaluation would make correctness depend on spelling, so a production adoption would need the MIDI comparison or a canonical pitch identity on answer events. The prototype leaves production untouched.

## Limits

- One note per beat only: no rhythm, duration, rests, ties or syncopation yet. The production note dictation is also one note per beat today, so the prototype matches it.
- Difficulty is a heuristic, not calibrated against learners. The weights and normalisations are guesses; threshold labels (easy/medium/hard) are not derived from this score yet.
- The natural-note world cannot exceed the weight of non-chromatic terms (about 86 points) because its chromatic term is always zero; the observed natural ceiling is around 80 in 1 octave because realistic constraints also limit interval and ambitus terms. Random scales with black keys reach around 90. A target of 100 is not reached by the current realistic generator.
- Target 0 has a floor around 11-12 in random scale mode and 4-5 in natural mode, from minimum length, register motion and black-key notes in the drawn scale.
- The generator uses rejection sampling (up to 64 candidates) to hit a target band. A production generator would need a cheaper single-pass construction or a cached candidate pool.
- Realism is rule-based and subjective. It does not check motif repetition, sequences, phrase balance, harmonic implications or whether the melody is singable.
- Key-aware spelling covers single sharps/flats from 12 major key signatures; it does not cover double accidentals, harmonic minor, melodic minor or pentatonic scales.
- The demo piano roll is a plain HTML grid, not the production `PianoRoll` component. It shows the row data and ids a production roll would need to provide.

## Open decisions for grilling

1. One scalar difficulty shown to learners, or several axes (length, interval, contour, chromatic) exposed separately? A single score is convenient for progression; separate axes explain why a melody is hard.
2. Does chromatic black-key load count toward melodic difficulty? It creates the natural-mode ceiling and makes random scales jump in score, even when the pitch set has only 7 notes.
3. How should target difficulty map to existing `easy` / `medium` / `hard` profiles and their beat budgets? Should auto length follow difficulty, or should length stay an independent control?
4. Should answer evaluation move to sounding pitch plus octave (MIDI) for note dictation? If yes, how do persisted answers and `SpelledNote` ids migrate, and which identity is stored on note events?
5. In scale mode, should the piano roll always show 12 chromatic rows per octave, or show only the scale's rows with a way to reveal chromatic notes? Should the scale and key be shown to the learner or hidden as part of the challenge?
6. Is the scale draw uniform over 12 keys and 6 modes, or weighted toward common major/natural-minor keys? Should the scale be drawn per question, per session or per difficulty tier?
7. Are the realism rules right, especially leap recovery, stable final degree, maximum plateau of two notes and maximum directional run of five? Should repeated notes ease difficulty, or count as another contour feature?
8. Do long scalar runs make dictation easier (predictable slope) or harder (memory length)? The current score treats turns as difficulty and reproduces long runs at low target.
9. Should the generator add motif repetition or sequences (for example a phrase repeated one step higher), which are realistic and add memory load without adding interval size?
10. How will the score be validated? A learner-facing progression needs data on first-attempt accuracy and response time per feature, not just an internal consistency check.
