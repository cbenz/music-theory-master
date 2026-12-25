# Music Theory Master

An application for learning music theory in practice, from the physics of sound through ear, voice, notation, chords and harmony. It is free software, multilingual, and local-first.

## Language

### Structure

**Section**:
A grouping node in the tree of musical knowledge, such as `Sound & acoustics`, `Notes`, `Rhythm & meter`, `Intervals`, `Scales & keys`, `Chords`, or `Harmony & progressions`. A **Section** can contain child **Sections** and **Topics**, holds zero or more **Explore** activities, and can carry an optional **Section quiz**. It has no **Tutorial** of its own.
_Avoid_: Chapter, category.

**Topic**:
A leaf learning concept in the tree, such as `Note names` or `Note length`. A **Topic** carries one mixed **Activity** (Tutorial and Quiz modes sharing one **Question pool**) and zero or more **Explore** activities.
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

**Quiz**:
The scored mode of an **Activity**, drawing **Questions** from the Topic's **Question pool** and recording attempts and successes in **Progress**. A session draws its Questions at start, without duplicate Questions even non-consecutive, for the learner-chosen length and difficulty; the pool is validated before the session starts.

**Section quiz**:
An optional scored **Quiz** attached to a **Section**, covering the **Question pools** of all descendant **Topics** of that Section and never another Section quiz. It has no **Tutorial**.
_Former name_: Topic quiz.

**Skill**:
What the learner practises, described on two axes: **Perception** (read or hear the prompt) and **Production** (name, play, sing, or write the answer). Shown on **Activities** and **Questions** in place of **Layer** and **Tradition**.

**Perception**:
The input side of a **Skill**: reading a **Representation** (`read`) or hearing the prompt (`hear`).

**Production**:
The response side of a **Skill**: naming, playing (keyboard, piano roll, tapping), singing, or writing. Writing applies to **Sheet music**; for other **Representations** the response is called manipulation.

**Question format**:
The task template of a **Question** (identify, compare, construct, fix), combining a **Perception** and a **Production** rather than forming a third skill axis. Comparing is a judgement on what is perceived, answered by naming or playing; fixing is a perceived error corrected by naming, playing or writing.

### Questions and representations

**Question template**:
The generator definition of a **Question**: its **Question format**, **Perception**, **Production**, object, difficulty, allowed **Representations** and parameters. A **Question** is an instance of a template with concrete parameter values.

**Question**:
An atomic generated item inside a **Quiz** or **Mini-quiz**, made of a statement, an expected answer, its **Skill** facets, its **Layer**, its **Tradition** when relevant, and the **Representations** it uses.

**Question pool**:
The set of **Question templates** an **Activity** draws from to generate the **Questions** of its **Quiz**.

**Hint**:
Optional help attached to a **Question** (shown next to the prompt) that explains or nudges without giving the answer. Using a Hint reduces that Question's score by 10 points.

**Representation**:
A surface used to present or manipulate musical notions, such as **Sheet music**, piano keyboard, piano roll, fretboard, waveform, spectrum, chromatic circle, scale degrees, solfège, or audio only. A **Tutorial Step** or **Question** may declare one or several **Representations** shown together and synchronized on the same note or selection.

**Sheet music**:
Staff notation as a **Representation**, with reading and writing.

**Piano roll**:
A pitch-by-time grid where pitch is a row and duration a horizontal length, used to read and manipulate notes and rhythmic values. It is reserved for pitch-and-time displays; selecting a single note uses the note picker.
_Former name_: Note grid.

**Representation lesson**:
A **Step** or block of a **Tutorial** that teaches how to read or manipulate one **Representation** for a given notion. It is tagged by that Representation and appears both in its Topic's Tutorial and in the virtual tutorial of that Representation.

**Representation collection**:
A virtual **Topic** in the `Representations` **Section** that gathers **Representation lessons** and notation activities by surface (`Sheet music`, `Piano keyboard`, `Piano roll`, later chromatic circle, fretboard). It holds no duplicated content; its entries point to the source content and its progress is derived. Within `Sheet music`, topics alternate reading and writing; within the other collections, topics alternate reading and manipulation. Representation collections are outside the **Mixed quiz** queue. Each collection offers its own **Quiz** over the Questions of all source **Topics** tagged with that **Representation**; it shares the per-question spaced-repetition schedule with source quizzes and has no separate completion obligation or stored score.

**Notation-dependent activity**:
An **Activity** whose purpose is reading or writing **Sheet music**. Every other **Activity** must offer at least one non-sheet **Representation**.

**Notation nudge**:
A non-blocking hint shown when **Sheet music** is used before the learner has completed the note-reading lesson, linking to it.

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
A snapshot of a missed **Question** kept with a spaced-repetition schedule (fixed intervals at first), replayed when due. Each **Question** has one shared spaced-repetition state: every **Quiz** entry point (per-Topic **Quiz**, **Section quiz**, **Mixed quiz**, virtual collection **Quiz**) reads and updates the same schedule.
_Avoid_: Anki card, flashcard.

**Favorite**:
A **Topic** the learner has starred to find it quickly and filter the list of **Sections**. Persisted with **Progress**.

**Award**:
A tier earned on a **Topic** from the streak of its first-try correct answers: Bronze at 10, Silver at 20, Gold at 30, Platinum at 50. A wrong first attempt resets the Topic's streak.
