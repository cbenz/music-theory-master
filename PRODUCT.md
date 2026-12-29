<!-- impeccable:product-schema 1 -->

# Product

<!-- Headless init: no interactive interview was available. Facts below are inferred from the v3 spec (#39), GLOSSARY.md, README.md and the repository; confirm open items with the maintainer. -->

## Platform

web

## Users

Music learners who want to understand and practise music theory, from the physics of sound through notes, rhythm, intervals, scales, chords and harmony. They use the app on a phone and on a desktop browser, often without a teacher and without wanting to create an account. Secondary audience: the maintainer, who authors and validates curriculum content one Topic at a time.

## Product Purpose

Music Theory Master teaches music theory in practice. The learner manipulates the concept first, reads short notebook-like Tutorials, answers generated Questions, and reviews what they missed through spaced repetition. Success means the tree of Sections and Topics is readable, practice sessions measure real knowledge on a 10-point scale, the learner can target a combination of generators in a Custom quiz, and the maintainer can add validated content without breaking previous Topics.

## Positioning

The app starts from acoustics and direct manipulation instead of notation drill, runs entirely in the browser with local persistence and no backend, and keeps its teaching model open and inspectable as free software. The content is generated from typed question templates and constrained musical Generators rather than a fixed list of repeated questions.

## Operating Context

- Responsive progressive web app in French and English, used on phones and desktop browsers, installable and usable offline.
- Local-first storage in IndexedDB, with JSON export and import; no account, sync or server.
- The v3 learning tree has Sections, Topics and Explore activities; the home at `/` lists collapsible Section cards with three calls to action, a Review page, Favorites and a Custom quiz builder.
- Content is authored as per-Topic TypeScript modules built from Generators and Question templates, validated by schema and snapshot tests, with a preview bench.
- Learners report content problems by copying a prefilled GitHub-ready context block; the software is public under GPL-3.0-or-later.

## Capabilities and Constraints

- **Sections and Topics**: a Section may contain child Sections, Topics, zero or more Explore activities and an optional Section quiz. A Topic carries one Activity with a Tutorial and a Quiz sharing one Question pool. Display order is array order; there is no guided path, ordering, difficulty level, dependency field or tag/facet.
- **Tutorials**: Steps are ordered flows of text, non-interactive illustrations and interactive blocks, with at most one optional authored checkpoint per Step. A Tutorial completes when every Step has been reached, skipped Steps included. Step checkpoints do not count toward Progress, SRS, score or Awards.
- **Quizzes**: a session draws its Questions at start without duplicates, fixes a seed, validates pool sufficiency and persists active state for reload. First attempt is authoritative for score and SRS; correction and retry remain possible while `Suivant` stays enabled. Score is shown on 10.
- **Question generation**: Generators produce constrained musical objects; Question templates compose a Generator, format (`identify`, `discriminate`, `construct`, `fix`), Perception (`read`, `hear`), Production (`name`, `designate`, `play`, `sing`, `write`), difficulty, allowed Representations and Answer controls. Dictation is an ordinary Question family (note, written rhythm, tapped rhythm and long segmented rhythm) with explicit prompt representation, optional visual-prompt audio and live or memory timing; it appears in Topic, Section, Custom, Mixed, Review and SRS flows, and Custom quizzes configure those dictation axes.
- **Representations and controls**: Representations are passive views; Answer controls own selection and validation through one domain compatibility matrix. One PianoKeyboard, PianoRoll, NoteSelector and ChordSelector are used everywhere. Audio-only is valid input, never required output.
- **Custom quizzes and Favorites**: Custom quizzes are ephemeral configurations that persist only when starred as a Favorite; they share SRS and Review items but never validate a Topic, change its best score or contribute to Awards. There is no quiz history and pinned questions are removed.
- **Awards and Review**: Bronze, Silver, Gold and Platinum Awards per Topic at first-try correct streaks of 10, 20, 30 and 50 in the fixed Topic Quiz; a wrong first attempt resets the streak. Review items are replayed from `/review`.
- **Scope**: Western music only, with an explicit About page on the project goal, maintainer and uncovered traditions. No backend, accounts, cloud sync or authenticated GitHub issue creation. Development storage resets on schema changes; migration is required after the user data format stabilizes.
- **Languages**: every user-visible string is localized through Paraglide in English and French; URLs stay English without a locale prefix. (Inferred from AGENTS.md and ADR 0006.)

## Brand Commitments

- Name: Music Theory Master.
- Free software under GPL-3.0-or-later.
- Brand icon reuses the Music Theory Assistant icon (Lucide MusicIcon in a rounded square) for the header, favicon and PWA icons. The user avatar is a generic user silhouette.
- All interface icons come from Lucide.
- Tone: plain, educational, honest about scope; French and English are first-class locales.

## Evidence on Hand

- Domain vocabulary in `GLOSSARY.md`; architecture decisions in `docs/adr/`.
- Existing visual tokens in `src/routes/layout.css` and shadcn-svelte components in `src/lib/components/ui/`.
- Brand assets in `static/icons/` and `static/favicon.svg` (currently a waveform mark, to be replaced by the Music Theory Assistant icon).
- No testimonials, press, case studies or user metrics exist; do not invent them.

## Product Principles

1. Manipulation and listening come before naming; every explanation should connect to something the learner can play, hear or point at.
2. Knowledge is measured honestly: first attempts count, scores are readable on 10, and Custom quizzes never inflate Topic completion or Awards.
3. One coherent learning tree and one routing scheme keep Sections, Topics, Explore, Tutorials and Quizzes predictable.
4. Practice is local-first and private; the browser is the only backend.
5. The project states its Western scope and limits openly and keeps its content and source auditable.

## Accessibility & Inclusion

- The interface must work on mobile and desktop, without horizontal overflow, keeping names and descriptions readable and targets usable by touch.
- Every user-visible string is translated in English and French; no hardcoded visible text.
- Controls must expose accessible labels and states; audio is an optional input path, never a required output.
- Motion, focus and contrast follow the shared design system recorded in `DESIGN.md`.
