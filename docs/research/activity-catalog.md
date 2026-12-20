# Research: activity catalog by topic

Date: 2026-12-20 — Status: proposal to review, supports the v1 scope
discussion.

Goal: give concrete activity examples per Topic so the representation
contract (`default` + `allowed` representations) and the v1 cut can be
checked against something real. Each example states:

- **What the user does** (the interaction mode)
- **Representation(s)** — `default`, then alternatives the user may switch
  to, or "fixed" when the activity restricts it
- **Source** — `existing` (already coded in a predecessor project),
  `spec` (written in a predecessor doc, not coded), or `reference` (seen in
  ABRSM / Trinity / RCM / Open Music Theory / musictheory.net / Auralia /
  EarMaster).

Activity archetypes that recur across sources:

1. **Identify** — given a representation, name it (note, interval, chord,
   scale, rhythm, cadence).
2. **Construct** — given a name, build it (place a note, build a chord,
   write a scale).
3. **Compare** — decide between two heard/seen items (higher/lower, equal,
   which interval is larger).
4. **Dictate / transcribe** — hear something, produce its notation.
5. **Play back / echo** — hear something, tap or sing it back.
6. **Spot the error / fix** — find or repair a mistake.
7. **Explore** — free manipulation of a Topic with linked representations
   (the Explorateur space, not scored).

## Reading notes & notation

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Name the note | A note is shown; pick/type its name | default staff; allowed piano keyboard | reference (musictheory.net, RCM, Composing Gloves) |
| Place the note | A note name is given; click the staff position | default staff; allowed piano keyboard | reference (musictheory.net) |
| Name the piano key | A key is highlighted; name the note | default keyboard; allowed staff | reference (musictheory.net) |
| Hear and find the key | A pitch plays; click the matching piano key | default keyboard + audio; allowed chromatic circle | reference (musictheory.net, Auralia "Absolute Pitch") |
| Match frequency to note | Find the note whose frequency matches a played frequency | default keyboard/audio | existing (`PitchModel`, assistant `/notes`) |
| Find all notes in an octave | Sing/play and collect every note with the right pitch | default chromatic circle/notes line + audio | existing (`notes-line`, `chromatic-circle` in assistant) |
| Tuning comparison | Two notes play; say whether the second is sharp, flat, or in tune | audio fixed | reference (Auralia "Tuning") |

## Rhythm & meter

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Pulse tapping | Tap to the beat/pulse of a played example | audio fixed, metronome; tap input | reference (ABRSM, RCM, Auralia) |
| Tempo tapping | Tap the tempo of a melody that plays | audio fixed; tap input | reference (Auralia pulse tapping; idea note) |
| Rhythm clapback | A rhythm plays; tap it back in time | default rhythm notation + audio; fixed | reference (RCM, EarMaster) |
| Rhythm identification | Listen to a rhythm, pick the matching notation | default audio; allowed notation choices | reference (RCM, EarMaster, Composing Gloves) |
| Rhythm sight-reading | Read a rhythm and tap it in time | default notation + metronome; fixed | reference (EarMaster) |
| Rhythm dictation | Hear a rhythm and enter its notes/rests | default audio; answer in notation | reference (Auralia, EarMaster) |
| Place the barlines | Given a stream of notes, put barlines in the right place | default notation | reference (Composing Gloves) |
| Note value math | Solve "3/4 = ?/8 + ?/16" with note/rest values | default notation | reference (Composing Gloves) |
| Rhythm error detection | Hear a rhythm and spot where the notation differs | default notation + audio | reference (EarMaster) |
| Explore a rhythm pattern | Build `c8 c8` or `c8. c16` and see/hear it | default notation; allowed piano roll | spec (assistant docs "Rhythm explorer") |
| Note & rest ID | Identify a note/rest symbol and its value | default notation | reference (Composing Gloves, ABRSM Trinity) |

## Intervals

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Interval identification (visual) | Two notes shown; name the interval | default staff; allowed piano keyboard, fretboard | reference (musictheory.net, ABRSM) |
| Interval construction | Given a note and interval name, place the second note | default staff; allowed piano keyboard | reference (musictheory.net, ABRSM) |
| Interval ear ID | Hear two notes; name the interval | default audio; allowed keyboard hint | reference (musictheory.net, Auralia, EarMaster) |
| Interval comparison | Hear two intervals; say which is larger | audio fixed | reference (Auralia, EarMaster) |
| Interval singing | Sing the second note of a given interval | default audio + pitch detection | reference (Auralia, EarMaster) |
| Click two notes, see the interval | Free exploration: click any two notes on a representation and read the interval | default piano keyboard; allowed staff, chromatic circle | spec (idea note "Explorateur") |
| Name + first note → reconstruct | Give the interval nature and first note; see it rebuilt | default staff + keyboard | spec (idea note "Explorateur") |
| Identify generic size only | Same as interval ID, quality hidden/ignored | default staff | reference (RCM Level 1, MyMusicTheory) |

## Scales & keys

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Identify the scale | A scale is shown; name its root and type | default staff; allowed piano keyboard, chromatic circle | reference (musictheory.net, RCM) |
| Construct the scale | Given root and type, place its notes | default staff; allowed keyboard | reference (musictheory.net, ABRSM Trinity) |
| Fix the scale | A scale has a wrong note; move it so it becomes e.g. major | default staff; allowed keyboard | reference (assistant README idea) |
| Ear scale ID | Hear a scale; name its type | audio fixed; optional keyboard hint | reference (musictheory.net, RCM, Auralia) |
| Scale explorer | Pick a scale or enter intervals, see degrees or a key, play up/down, highlight the current note everywhere | default staff + intervals + piano; all linked | spec (explorer `scale-explorer.md`), existing catalogs/playback (assistant) |
| Scale degree labeling | Given a melody/scale, label each note with its degree | default staff | reference (Composing Gloves, RCM) |
| Key signature ID / construction | Identify or build a key signature | default staff | reference (musictheory.net, ABRSM) |

## Chords

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Identify the chord | A chord is shown; name root + quality (+ inversion) | default staff; allowed keyboard, chord cards | reference (musictheory.net, ABRSM) |
| Construct the chord | Given a chord symbol, build it on staff/keyboard | default staff; allowed keyboard | reference (musictheory.net, assistant README idea) |
| Fix the chord | A chord has a wrong note; fix it to match e.g. C7 | default staff; allowed keyboard | reference (assistant README idea) |
| Build all inversions | Given a chord, produce its inversions | default staff; allowed keyboard | reference (assistant README idea, Open Music Theory) |
| Ear chord ID | Hear a chord; name its quality (and later inversion/degree) | audio fixed; optional keyboard hint | reference (musictheory.net, RCM, EarMaster) |
| Count the notes in a chord | Hear N notes together; say how many | audio fixed | reference (ear-pro README idea) |
| Chord explorer | Pick root and chord type; see and play it | default keyboard/chord cards; allowed staff | existing (assistant `/chords`) |
| Chord inversions explorer | Flip a chord through positions and hear each | default staff + keyboard | reference (Open Music Theory) |

## Harmony, progressions, cadences

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Diatonic chord ID | Given a key and a scale degree, name the triad (Roman numeral) | default staff; allowed keyboard | reference (ABRSM, Open Music Theory, Composing Gloves) |
| Build from Roman numeral | Given key + numeral, build the chord | default staff; allowed keyboard | reference (Composing Gloves) |
| Harmonic function ID | Label chords as tonic / predominant / dominant | default staff | reference (Composing Gloves) |
| Progression ID (visual) | Label each chord in a progression with Roman numerals | default staff | reference (ABRSM, Trinity, Composing Gloves) |
| Progression ID (ear) | Hear a progression; name the chords | audio fixed | reference (RCM Level 5-8, EarMaster) |
| Progression builder | Complete a progression with missing Roman numerals under constraints | default staff/keyboard | reference (Composing Gloves) |
| Progression error detection | Find the wrongly labelled chord in a progression | default staff | reference (Composing Gloves) |
| Cadence ID | Hear or see the end of a phrase; name the cadence | default audio + staff; audio fixed variant | reference (RCM, Auralia, ABRSM) |
| SATB / voice-leading check | Build a 4-part chord or critique spacing/doubling/voice crossing | default staff | reference (Open Music Theory, ABRSM Grade 6+) |
| Harmonize a melody | Given a melody, choose chords that fit | default staff + keyboard | reference (Trinity, ABRSM, RCM) |

## Melody, pitch & singing

| Activity | What the user does | Representations | Source |
| --- | --- | --- | --- |
| Are the two notes equal? | Hear two notes; yes/no | audio fixed | existing (ear-pro-2000) |
| Higher or lower? | Hear two notes; say which is higher | audio fixed | existing (ear-pro-2000) |
| Which note is highest/lowest? | Hear N notes; pick the extreme | audio fixed | reference (ear-pro README idea) |
| Pitch direction / pattern ID | Hear a short pattern; describe its contour | audio fixed | reference (RCM Prep, Auralia) |
| Sing a played note | Hear a pitch; sing it; get real-time pitch feedback | audio + pitch curve/microphone | reference (Auralia, EarMaster, idea note "Pitch Ninja") |
| Sing an interval / scale | Sing the target interval or scale from notation | default staff + microphone | reference (Auralia, EarMaster) |
| Melody playback / singback | Hear a melody; sing or play it back | audio + microphone/keyboard | reference (RCM, EarMaster) |
| Melodic dictation | Hear a melody; write it on the staff | default audio → notation answer | reference (Auralia, EarMaster, RCM) |
| Melodic comparison | Hear two melodies; identify what changed | audio fixed | reference (Auralia) |
| Sight-singing | Sing a melody from the score | default staff + microphone | reference (Auralia, EarMaster) |

## How this feeds the v1 decision

- The v1 cut (notes, intervals, chords, note reading; rhythm and mic later)
  covers a coherent slice of Identify / Construct / Compare / Explore
  activities that need no real-time engine beyond simple note playback.
- The **Explorateur** already has concrete specs in the predecessor docs
  (scale explorer, chord explorer, rhythm explorer, interval explorer).
- The **Quiz** can start with the ear-pro-2000 engine shape (statement /
  answer / score / config) and add activity types gradually.
- Real-time activities (rhythm tapping, tempo, mic pitch detection,
  synchronized playhead) are catalogued here so the representations and
  audio seams can be designed for them now without shipping them in v1.
