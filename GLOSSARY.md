# Music Theory Master

An application for learning music theory in practice, from the physics of sound through ear, voice, notation, chords and harmony. It is free software, multilingual, and local-first.

## Language

### Structure

**Topic**:
A node in the tree of musical knowledge, such as `Sound & acoustics`, `Notes & notation`, `Rhythm & meter`, `Intervals`, `Scales & keys`, `Chords`, or `Harmony & progressions`. A **Topic** can have child **Topics** and holds **Activities**.
_Avoid_: Subject, concept.

**Activity**:
An item attached to a **Topic**, tagged as one of **Tutorial**, **Quiz**, or **Explore**. It is the unit shown in the fog-of-war view and tracked in **Progress**.
_Avoid_: Exercise, lesson.

**Tutorial**:
An ordered **Activity** made of **Steps** that explains a notion, often with interactive blocks, and can contain **Mini-quizzes** between steps.

**Step**:
One screen of a **Tutorial**, with next/previous navigation.

**Mini-quiz**:
A checkpoint between two **Steps** of a **Tutorial**. Passing it unlocks the next **Step** by default, with an option to skip; its answers are not counted in **Progress** or in spaced review.

**Quiz**:
A scored **Activity** that tests one **Skill** at a **Level**, generating **Questions**.
_Avoid_: Test, exam.

**Topic quiz**:
A **Quiz** marked as a recap, covering all regular quiz **Activities** of a **Topic** and its descendant **Topics** (the same scope as Topic completion); it never includes another Topic quiz and has no **Skill** or **Level** of its own.

**Explore**:
An unscored **Activity** for free manipulation of a **Topic** (for example an interval explorer or the impulse tapper). It has no **Level** and no **Series**, is always accessible without prerequisites, and is tracked only as visited.

**Skill**:
What the learner must know how to do, tested by a **Quiz**: identify, construct, compare, dictate, sing, fix, and similar.
_Avoid_: Task, interaction mode.

**Level**:
The ordinal position of an **Activity** inside its **Series**. A tutorial is at the **Level** matching its order in the topic, and a quiz is at the **Level** matching its difficulty for its **Skill**.

**Series**:
An ordered sequence of **Activities** sharing the same **Topic** and tag: the tutorials of a **Topic**, or the quizzes of a given **Topic** and **Skill**. A **Level** is unique within its **Series**.

### Questions and representations

**Question**:
An atomic generated item inside a **Quiz**, made of a statement, an expected answer, and the **Representations** it uses.

**Representation**:
A surface used to present or answer a **Question**, such as staff notation, piano keyboard, piano roll, fretboard, waveform or spectrum, chromatic circle, scale degrees, solfège, or audio only. An **Activity** declares a default **Representation** and the ones the learner may switch to.

**Notation-dependent activity**:
An **Activity** whose purpose is reading or writing staff notation. Every other **Activity** must offer at least one non-staff **Representation**.

**Notation nudge**:
A non-blocking hint shown when the staff **Representation** is used before the learner has completed the note-reading tutorial and its quizzes, linking to that tutorial.

### Layers and culture

**Layer**:
The primary classification of an **Activity** or **Question**: `physical`, `psychoacoustic`, or `cultural`. A **Topic** can mix several **Layers** through its **Activities**.

**Tradition**:
An optional label on cultural content, for example `western-common-practice`, extensible to other musical traditions.
_Avoid_: Genre, style.

### Progress

**Progress**:
The record kept per **Activity**: status (`not-started`, `in-progress`, `done`), attempts, successes, last practice date, and recent sessions. A **Topic** is `done` once all its **Tutorials** and **Quizzes** (including the **Topic quiz**) in its subtree have been done at least once; **Explore** activities only record a visit and never block completion. A **Topic** with no **Tutorials** or **Quizzes** has no scoring obligations and therefore counts as `done`, whether or not its **Explore** activities have been visited.

**Pinned question**:
A snapshot of a **Question** kept in the learner's space for later practice.

**Review item**:
A snapshot of a missed **Question** with a spaced-repetition schedule (fixed intervals at first), replayed when due.
_Avoid_: Anki card, flashcard.
