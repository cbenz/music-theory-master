# Music Theory Master

An application for learning music theory in practice, from the physics of sound through ear, voice, notation, chords and harmony. It is free software, multilingual, and local-first.

## Language

### Structure

**Section**:
A grouping node in the tree of musical knowledge, such as `Sound & acoustics`, `Notes`, `Rhythm & meter`, `Intervals`, `Scales & keys`, `Chords`, or `Harmony & progressions`. A **Section** can contain child **Sections** and **Topics**, holds zero or more **Explore** activities, and can carry an optional **Section quiz**. It has no **Tutorial** of its own.
_Avoid_: Chapter, category.

**Topic**:
A leaf learning concept in the tree, such as `Note names` or `Note length`. A **Topic** carries one mixed **Activity** (Tutorial and Quiz modes sharing one **Question pool**); **Explore** activities belong to **Sections**, not Topics.
_Avoid_: Subject, lesson.

**Activity**:
The learning offer of a **Topic**, combining a **Tutorial** mode and a **Quiz** mode. The Quiz draws its **Questions** from the Topic's **Question pool**; the Tutorial's **Mini-quizzes** use a Question tied to their **Step**, not drawn from the pool. Tutorial progress and quiz stats are recorded separately.
_Avoid_: Exercise.

**Explore**:
An unscored activity attached to a **Section** (zero or more per Section; **Topics** carry none) for free manipulation of a concept, for example an interval explorer, an envelope builder or a multi-oscillator sound lab. It has no scoring, is always accessible without prerequisites, and is tracked only as visited. Only an **Explore** lets the learner compose the set of **Representations** freely; an **Explore** never blocks completion.

**Tutorial**:
The guided mode of an **Activity**: an ordered sequence of **Steps** that explains a notion with information blocks and can contain a **Mini-quiz** in a Step. A **Step** can gate `Next` on a required manipulation or Mini-quiz; a `Skip` action always exists. A **Tutorial** is completed once every **Step** has been reached, skipped Steps included; the learner has received the information, and the **Quiz** is what measures knowledge. The **Representations** shown together in a Step are authored by the content and synchronized; the learner does not compose them.

**Step**:
One screen of a **Tutorial**: an ordered flow of blocks (text, non-interactive illustrations with their own rendering parameters, interactive blocks) with previous/next navigation and at most one optional checkpoint to unlock the next **Step**. Revisiting a passed Step shows its selected answer; a skipped Step stays skipped with no answer selected and `Next` disabled.

**Mini-quiz**:
The optional checkpoint of a **Step**, made of at most one **Question** tied to the information shown at that **Step** rather than drawn from the Topic's **Question pool**. Passing it unlocks the next **Step**, without advancing on its own and keeps the selected answer visible on revisit; a skipped checkpoint is remembered as skipped, awards no points and shows no answer; its answers are not counted in **Progress** or in spaced review.

**Interactive block**:
A block of a **Tutorial Step** that lets the learner manipulate a notion directly, such as a frequency slider, a multi-octave keyboard, a piano roll without timeline or a movable staff note. It may embed a **Representation** and reports observations to the Step checkpoint, but it is neither a **Representation** nor an **Answer control**.
_Avoid_: Playground, challenge.

**Quiz**:
The scored mode of an **Activity**, drawing **Questions** from the Topic's **Question pool** and recording attempts and successes in **Progress**. A session draws its Questions at start, without duplicate Questions even non-consecutive; the pool is validated before the session starts. A Topic's fixed Quiz mixes the question types of its content with the length and difficulty authored by its content; narrowing question types, length or difficulty starts a **Custom quiz**, which no longer validates the Topic.

**Quiz session**:
One run of a **Quiz** (Topic, Section, Mixed, Review or Custom), drawn at start with a seed, with its Question order and answer state persisted for reload.

**Custom quiz**:
A learner-defined quiz configured from **Generators**, question classification, length, difficulty and allowed **Representations**. It is ephemeral until starred as a **Favorite**, is not attached to a **Topic**, and never validates a Topic or counts toward its best score or **Awards**. Its Questions share the per-question spaced-repetition state and Review items with every other Quiz entry point.

**Section quiz**:
An optional scored **Quiz** attached to a **Section**, covering the **Question pools** of all descendant **Topics** of that Section and never another Section quiz. It has no **Tutorial**.
_Former name_: Topic quiz.

**Skill**:
What the learner practises, described on two axes: **Perception** (read or hear the prompt) and **Production** (name, designate, play, sing, or write the answer). Shown on **Activities** and **Questions** in place of **Layer** and **Tradition**.

**Perception**:
The input side of a **Skill**: reading a **Representation** (`read`) or hearing the prompt (`hear`).

**Production**:
The response side of a **Skill**: naming a value, designating one of the presented candidates, playing (keyboard, piano roll, tapping), singing, or writing. Writing applies to **Sheet music**; for other **Representations** the response is called manipulation.

**Question format**:
The task template of a **Question** (identify, discriminate, construct, fix), combining a **Perception** and a **Production** rather than forming a third skill axis. Identify produces a value for one object; discriminate designates the object satisfying a predicate among N presented candidates, with uniqueness guaranteed by the generator, and absorbs ordering comparisons such as choosing the highest note; construct produces an object matching constraints; fix corrects a perceived error.

### Questions and representations

**Generator**:
A constrained producer of musical objects (notes, intervals, chords, durations, frequencies) used to build **Questions**. Its parameters narrow the generated subset, for example only augmented and diminished chords or only major and seventh chords.

**Question template**:
The authored composition of a **Generator**, a **Question format**, **Perception**, **Production**, difficulty, allowed **Representations** and **Answer controls**. A **Question** is an instance of a template with concrete parameter values and a chosen Representation.

**Question**:
An atomic generated item inside a **Quiz** or **Mini-quiz**, made of a statement, an expected answer, its **Skill** facets, its **Layer**, its **Tradition** when relevant, the **Representations** it uses and its **Answer control**.

**Question pool**:
The set of **Question templates** an **Activity** draws from to generate the **Questions** of its **Quiz**.

**Hint**:
Optional help attached to a **Question** (shown next to the prompt) that explains or nudges without giving the answer. Using a Hint reduces that Question's score by 10 points.

**Pitch class**:
A note name with its accidental, without octave, for example F sharp or D flat. A pitch-class answer names a note independently of its register; a pitched object includes its octave.

**Chord symbol**:
A chord described without octave as a root pitch class plus a quality.

**Answer control**:
The response contract of a **Question**: the shape of the expected **Production** and the **Representations** that can carry it, chosen through a capability matrix. It is realised by a **Selector** or a **Builder** for composed answers, and by the explicit choice selector or number input prompts for simple choice and numeric answers; each Question carries its own Answer control.

**Selector**:
An **Answer control** UI that picks one or more components of an answer at pitch-class level, without octave: a note name and/or accidental (NoteSelector), an interval number and/or quality (IntervalSelector), or a chord root and/or quality (ChordSelector).

**Builder**:
An **Answer control** UI that builds a complete pitched musical object, octave required, by selecting notes on a construction **Representation** such as the piano keyboard or the pitch-row piano roll: NoteBuilder, IntervalBuilder, ChordBuilder. Octaves are chosen on the Representation, never through a numeric input.

**Representation**:
A surface used to present or manipulate musical notions, such as **Sheet music**, piano keyboard, piano roll, fretboard, waveform, spectrum, chromatic circle, scale degrees, solfège, or audio only. A **Tutorial Step** or **Question** may declare one or several **Representations** shown together and synchronized on the same note or selection.

**Sheet music**:
Staff notation as a **Representation**, with reading and writing.

**Note event**:
A note rendered as one selectable item in a **Representation**: with a start and a duration on the **Piano roll**, or a written position on **Sheet music**. It is distinct from a pitch row: several **Note events** can share a pitch and are selected individually. Each Note event has a stable identity, distinct from its pitch and preserved when its pitch, time or order changes; selection and keyboard focus reference that identity.
_Avoid_: Bar, cell, note (when referring to an event).

**Note events editable**:
A **Representation** whose **Note events** expose a common editing contract: a `snapStep`, a keyboard focus moving from one Note event to the next, and shared shortcuts for selection, pitch and time changes. The piano roll and Sheet music are Note events editables; the piano keyboard and pitch-row pickers are not.

**Keyboard focus**:
The single **Note event** that currently holds keyboard navigation focus in a **Note events editable**. It is distinct from the **Selection**: shortcuts act on the Selection, while the Keyboard focus only moves with `Tab` and feeds selection shortcuts.

**Selection**:
The set of **Note events** on which the editing shortcuts and pointer gestures act. It is owned by the caller of the **Representation**; the Keyboard focus is a separate state, and an action never targets the focused Note event unless it is also selected.

**Piano roll**:
A pitch-by-time grid where pitch is a row and duration a horizontal length, used to read and manipulate **Note events** and rhythmic values. Without a timeline it can act as a pitch-row picker, where each displayed row is a full-width virtual event for a **Builder** and selecting a single pitch class uses a **Selector**, or show a full-width list of **Note events** whose selection targets the events themselves.
_Former name_: Note grid.

**Rhythm mode**:
A mode of a pitch-bearing Representation where pitch is ignored: the piano roll collapses to a single row and the staff to a single line without a clef. Notes remain selectable and editable; sound is supplied outside the Representation, for example as a percussion timbre or a reference note.

**Audition**:
Hearing a note as its key or notehead is pressed on a **Representation**, for example to explore a keyboard before answering. The gesture belongs to the learner; it becomes a **Production** response only when an activity evaluates it.

**Playback**:
Listening to a sequence of **Note events** read from a **Representation**, with sounding notes marked and, where the geometry permits, a moving playhead. Timing belongs to whoever operates playback, not to the Representation; a **Tutorial** may play a sequence at its own tempo.

**Pressed**:
The transient state of a key or note while it sounds, whether from an **Audition** or a **Playback**. Distinct from selected and highlighted, which persist after the gesture.

**Audition**:
Hearing a note when its key or notehead is activated on a **Representation**, for example to explore a keyboard before answering. It applies to the piano keyboard, the piano roll and the staff. The gesture belongs to the learner; it becomes a **Production** response only when an activity evaluates it.

**Playable**:
A capability of a **Representation** whose keys can be pressed and held, emitting press and release intents and showing their pressed state. The piano keyboard is playable; the piano roll and the staff offer **Audition** only.

**Pressed**:
The transient state of a key while it is held down, by a learner's gesture or by a controller such as a **Tutorial** playing the keyboard. Distinct from selected and highlighted, which persist after the gesture.

**Playback**:
Listening to a sequence of **Note events** read from a **Representation**, with sounding notes marked and, where the geometry permits, a moving playhead. Timing belongs to whoever operates playback, not to the Representation; a **Tutorial** may play a sequence at its own tempo.

**Representation lesson**:
A **Step** or block of a **Tutorial** that teaches how to read or manipulate one **Representation** for a given notion. It is tagged by that Representation and appears both in its Topic's Tutorial and in the virtual tutorial of that Representation.

**Representation collection**:
A virtual **Topic** in the `Representations` **Section** that gathers **Representation lessons** and notation activities by surface (`Sheet music`, `Piano keyboard`, `Piano roll`, later chromatic circle, fretboard). It holds no duplicated content; its entries point to the source content and its progress is derived. Within `Sheet music`, topics alternate reading and writing; within the other collections, topics alternate reading and manipulation. Representation collections are outside the **Mixed quiz** queue. Each collection offers its own **Quiz** over the Questions of all source **Topics** tagged with that **Representation**; it shares the per-question spaced-repetition schedule with source quizzes and has no separate completion obligation or stored score.

**Notation-dependent activity**:
An **Activity** whose purpose is reading or writing **Sheet music**. Every other **Activity** must offer at least one non-sheet **Representation**.

**Notation nudge**:
A non-blocking hint shown when **Sheet music** is used before the learner has completed the note-reading lesson, linking to it.

### Dictation

**Dictation**:
A **Question** that asks the learner to transcribe or reproduce a sequence, rather than to name or recognise one object.
_Avoid_: Ear training exercise.

**Prompt representation**:
The **Representation** through which a **Question** is perceived, for example audio, **Sheet music**, or **Piano roll**.

**Answer mode**:
The way a **Dictation** is answered: `written` by placing **Note events** on the **Piano roll**, or `tapped` by reproducing **Onsets**.
_Avoid_: Input mode.

**Live timing**:
A **Tapped rhythm dictation** in which the learner taps while the prompt plays or remains visible.

**Memory timing**:
A **Tapped rhythm dictation** in which the prompt is presented, then hidden, then reproduced from memory. It requires audio.

**Onset**:
The instant at which a note begins, independent of its duration. In a rhythm, the gaps between **Onsets** carry the durations.
_Avoid_: Attack, beat.

**Note dictation**:
A **Dictation** in which the learner hears a melody and writes its successive pitches on the **Piano roll**; only the ordered pitches, including octave, are evaluated.

**Written rhythm dictation**:
A **Dictation** in which the learner hears a rhythm and draws its values on the **Piano roll** in **Rhythm mode**.

**Tapped rhythm dictation**:
A **Dictation** in which the learner reproduces a rhythm by tapping its **Onsets**, from an audio, staff, or piano-roll prompt.

**Segmented rhythm dictation**:
A **Dictation** on one continuous rhythm spanning several **Measures**, divided into **Segments** that are each presented and answered as one unit.
_Avoid_: Chained dictation, series.

**Measure**:
A rhythmic unit whose capacity in beats is fixed by the time signature; **Sheet music** draws barlines between **Measures**.

**Segment**:
A contiguous group of **Measures** in a **Segmented rhythm dictation**, presented and answered as one window. No **Note event** crosses a **Segment** boundary.

**Tie**:
A curved line joining two written notes of the same pitch across a barline, meaning one sustained sound. A **Tie** may appear inside a **Segment** but never at a **Segment** boundary.
_Avoid_: Slur.

### Layers and culture

**Layer**:
The primary classification of an **Activity** or **Question**: `physical`, `psychoacoustic`, or `cultural`. A **Topic** can mix several **Layers** through its **Activities**. Shown as a filter on topic pages, not as the main badge on activities.

**Tradition**:
An optional label on cultural content, for example `western-common-practice`, extensible to other musical traditions. Shown as metadata, not as the main badge on activities.
_Avoid_: Genre, style.

### Progress

**Progress**:
The record kept per **Topic** with two separate parts: tutorial state (steps reached, passed or skipped, current tutorial completion, and whether the Tutorial has been completed at least once) and quiz stats (attempts, successes, last practice date, recent sessions). The fact that a Tutorial was completed at least once is kept even if its current status is later set back to in progress or to do again. A **Topic** is `done` once its Tutorial and its Quiz have both been done at least once. A **Section** is `done` once all its descendant Topics are done and, when it has one, its Section quiz is done. **Explore** activities only record a visit and never block completion.

**Mixed quiz**:
A cross-Topic **Quiz** over the **Questions** of all **Topics** whose **Tutorial** is done, ordered by spaced repetition. It is distinct from a per-Topic **Quiz** and from a **Section quiz**, and excluded from virtual representation collections. Its entry point is the Review page.

**Review item**:
A snapshot of a missed **Question** kept with a spaced-repetition schedule (fixed intervals at first), replayed when due. Each **Question** has one shared spaced-repetition state: every **Quiz** entry point (per-Topic **Quiz**, **Section quiz**, **Mixed quiz**, **Custom quiz**, virtual collection **Quiz**) reads and updates the same schedule.
_Avoid_: Anki card, flashcard.

**Favorite**:
A **Topic** or a **Custom quiz** the learner has starred. Starred Topics filter the list of **Sections**; a starred Custom quiz is the only way it persists, keeping its title, constraints and lightweight stats. Unstarring deletes its configuration.

**Award**:
A tier earned on a **Topic** from the streak of its first-try correct answers in the Topic's fixed **Quiz**: Bronze at 10, Silver at 20, Gold at 30, Platinum at 50. A wrong first attempt resets the Topic's streak; **Custom quizzes** never contribute to the streak.
