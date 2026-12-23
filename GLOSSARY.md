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
The learning offer of a **Topic**, combining a **Tutorial** mode and a **Quiz** mode over the same **Question pool**. The Tutorial's **Mini-quizzes** reuse a subset of the Quiz's **Questions**. Tutorial progress and quiz stats are recorded separately.
_Avoid_: Exercise.

**Explore**:
An unscored activity attached to a **Topic** or **Section** for free manipulation of a concept, for example an interval explorer, an envelope builder or a multi-oscillator sound lab. It has no scoring, is always accessible without prerequisites, and is tracked only as visited. Only an **Explore** lets the learner compose the set of **Representations** freely; an **Explore** never blocks completion.

**Tutorial**:
The guided mode of an **Activity**: an ordered sequence of **Steps** that explains a notion with manipulable blocks and can contain **Mini-quizzes** between steps. A **Step** can gate `Next` on a required manipulation or Mini-quiz; a `Skip` action always exists. The **Representations** shown together in a Step are authored by the content and synchronized; the learner does not compose them.

**Step**:
One screen of a **Tutorial**, with previous/next navigation and one or more manipulable blocks.

**Mini-quiz**:
A checkpoint between two **Steps** of a **Tutorial**, drawn from a subset of the **Question pool** of the Topic's **Activity**. Passing it unlocks the next **Step**, without advancing on its own; its answers are not counted in **Progress** or in spaced review.

**Quiz**:
The scored mode of an **Activity**, drawing **Questions** from the Topic's **Question pool** and recording attempts and successes in **Progress**.

**Section quiz**:
An optional scored **Quiz** attached to a **Section**, covering the **Question pools** of all descendant **Topics** of that Section and never another Section quiz. It has no **Tutorial**.
_Former name_: Topic quiz.

**Skill**:
What the learner practises, described on two axes: **Perception** (read or hear the prompt) and **Production** (name, play, sing, or write the answer). Shown on **Activities** and **Questions** in place of **Layer** and **Tradition**.

**Perception**:
The input side of a **Skill**: reading a **Representation** (`read`) or hearing the prompt (`hear`).

**Production**:
The response side of a **Skill**: naming, playing (keyboard, note grid, tapping), singing, or writing. Writing applies to **Sheet music**; for other **Representations** the response is called manipulation.

**Question format**:
The task template of a **Question** (identify, compare, construct, fix), combining a **Perception** and a **Production** rather than forming a third skill axis. Comparing is a judgement on what is perceived, answered by naming or playing; fixing is a perceived error corrected by naming, playing or writing.

### Questions and representations

**Question**:
An atomic generated item inside a **Quiz** or **Mini-quiz**, made of a statement, an expected answer, its **Skill** facets, its **Layer**, its **Tradition** when relevant, and the **Representations** it uses.

**Question pool**:
The set of **Questions** an **Activity** can ask, shared by its **Quiz** and the **Mini-quizzes** of its **Tutorial**.

**Representation**:
A surface used to present or manipulate musical notions, such as **Sheet music**, piano keyboard, note grid, fretboard, waveform, spectrum, chromatic circle, scale degrees, solfège, or audio only. A **Tutorial Step** or **Question** may declare one or several **Representations** shown together and synchronized on the same note or selection.

**Sheet music**:
Staff notation as a **Representation**, with reading and writing.

**Note grid**:
A pitch-by-time grid where pitch is a row and duration a horizontal length, used to read and manipulate notes and rhythmic values. The historical player-piano roll is mentioned in its tutorial; the modern name is note grid.
_Former name_: Piano roll.

**Representation lesson**:
A **Step** or block of a **Tutorial** that teaches how to read or manipulate one **Representation** for a given notion. It is tagged by that Representation and appears both in its Topic's Tutorial and in the virtual tutorial of that Representation.

**Virtual representation collection**:
A view in the `Representations` branch that gathers **Representation lessons** and notation activities by surface (`Sheet music`, `Piano keyboard`, `Note grid`, later chromatic circle, fretboard). It holds no duplicated content; its entries point to the source content and its progress is derived. Within `Sheet music`, topics alternate reading and writing; within the other collections, topics alternate reading and manipulation.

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
The record kept per **Topic** with two separate parts: tutorial state (steps reached, passed or skipped, and tutorial completion) and quiz stats (attempts, successes, last practice date, recent sessions). A **Topic** is `done` once its Tutorial and its Quiz have both been done at least once. A **Section** is `done` once all its descendant Topics are done and, when it has one, its Section quiz is done. **Explore** activities only record a visit and never block completion.

**Pinned question**:
A snapshot of a **Question** kept in the learner's space for later practice.

**Review item**:
A snapshot of a missed **Question** with a spaced-repetition schedule (fixed intervals at first), replayed when due.
_Avoid_: Anki card, flashcard.
