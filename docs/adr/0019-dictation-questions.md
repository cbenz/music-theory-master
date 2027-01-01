# Dictation questions

_Status: accepted. Amends ADR 0012 (Question generation from Generators and Question templates)._

Dictations are ordinary generated **Questions** whose expected answer is a sequence and whose Answer control either writes **Note events** on the **Piano roll** or taps **Onsets**. The **Prompt representation** (`audio`, staff, piano roll) and the **Answer mode** (`written`, `tapped`) are orthogonal axes; a visual prompt may be accompanied by audio, and tapped dictation adds **Live timing** and **Memory timing**, with memory requiring audio. A **Segmented rhythm dictation** is one Question generated as a single continuous rhythm spanning several **Measures**, split into **Segments** for display and answer; values may cross internal measure barlines with a **Tie** on the staff, but never cross a **Segment** boundary, and each **Measure** is evaluated separately. Written rhythm answers on the **Piano roll** use beats without barlines or ties.

On the question prompt, replay is whole-sequence only: per-note playback is withheld because it would reveal the dictation targets, which amends ADR 0012's rule that multi-note prompts offer per-note playback. A note dictation Question is calibrated to a beat length chosen from 2, 4, 8 or 16 beats (one melody note per beat; easy 2 or 4, medium 4 or 8, hard 8 or 16), and its answer piano roll offers that same number of beats. The written answer can be played back from the piano-roll toolbar with the centralized metronome, purple active-note highlighting and a continuous moving playhead; selecting, adding or clicking a note, and clicking a pitch-row label when clicked-note playback is enabled, also plays it. The prompt has a stop control and restarting the melody cuts the previous notes and metronome ticks before scheduling a fresh aligned run. On a note dictation the piano roll shows only beat ticks (`rulerSubdivisions` = 1), snaps notes to beats, and uses a reduced `pixelsPerUnit` so a 16-beat answer fits without horizontal scrolling on desktop. Once the answer is validated, correct or incorrect, the answer control is read-only: notes can no longer be created or edited, but clicking answer notes or the gray dashed expected correction notes still plays them. Wrong answer notes and the answer control background are tinted red, and no separate post-answer replay buttons are shown.

## Considered options

- **Independent generated rhythm items chained in one exercise**: each item would restart the rhythm and break continuity. Rejected in favour of one continuous long rhythm split into **Segments**.
- **No measure boundaries inside a Segment**: values could never cross a barline, so the staff could never exercise **Ties**. Rejected; measures are respected for generation only as internal ties, never as **Segment** boundaries.
- **Draw measures without barlines on the staff**: hides the notation that justifies reading rhythm on a staff. Rejected; internal barlines and **Ties** are rendered, and segments carry none at their boundaries.
- **Keep per-note playback on the question prompt**: gives away the pitches or onsets one by one. Rejected; full replay remains unlimited, and individual playback applies only to the learner's written answer.

## Consequences

- The Question answer contract must support ordered sequences, and Answer controls gain dictation variants with read-only first events and read-only correction.
- A long segmented dictation remains one Question for Quiz, Progress, Review, and SRS, with its score aggregated from the measures.
- Dictation templates are ordinary Question templates, so Custom quizzes configure the four dictation Generators together with prompt representation, optional visual-prompt audio and live or memory timing; incoherent axis combinations are rejected by template validation.
- The preview bench lives under its own Dictations tab, separate from Topics; each dictation family has a browser-level smoke in E2E, and written rhythm answers on the Piano roll stay in beats without barlines or ties.
- If rendering **Ties** with VexFlow is not reasonable, the staff rendering path may move to a higher-level library such as OSMD while keeping the same public representation seam.
