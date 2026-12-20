# Research: free and freemium competitors

Date: 2026-12-20 — Status: stress-test of the project's reason to exist.

Question: beyond musictheory.net, which free or freemium sites/apps go
further (ear training, singing with microphone, rhythm, harmony, progress,
languages)? If several free tools already cover the idea, why build it?

## Summary table

| Tool | Price / account | Standout coverage | Gaps vs the idea |
| --- | --- | --- | --- |
| [musictheory.net](https://www.musictheory.net/) | Free, no account; paid offline apps | 39 lessons, 24 exercises (staff/keyboard/fretboard ID + construction, ear training) | No mic/singing, no rhythm tapping engine, English only, no saved progress |
| [Teoria](https://www.teoria.com/) | Free exercises; optional sign-in saves scores | Rhythmic/melodic/2- and 4-voice dictation, sight singing, harmonic progressions, advanced harmony (secondary functions, augmented 6th, Neapolitan, jazz, 12-tone); MIDI answers on desktop | Dense desktop UI, ad-hoc tool collection, not a guided three-space app |
| [ToneSavvy](https://tonesavvy.com/) | Free drills, no account; paid teacher layer | Note names, interval/chord building & ID (with inversions), chord functions, rhythm dictation & performance, key signatures, scales & modes, functional ear training, melodic dictation, guitar/strings | Free sessions do not save scores; teacher assignment layer paid |
| [Musicca](https://www.musicca.com/) | Free, account saves progress and removes ads | Lessons + exercises, progress tracking, leaderboard | Ads without account; no native app/offline; not singing-focused |
| [440 Lab](https://440lab.com/) | Free, ad-free, no account, local browser | Tuner, metronome, tap-tempo, mic-scored sheet-music practice (pitch + timing), intonation ear training, MIDI playback with synchronized score/piano roll | Tool collection, no courses/curriculum, no account/sync |
| [Tonissimo](https://tonissimo.com/) | Free, no ads, no sign-up, on-device mic | Tuner, pitch monitor, vocal warm-ups, choir part trainer, interval singing, pitch memory, functional ear training, rhythm echo/reading, chord progressions, polyrhythm | Tool collection, no guided notebook/course, no account |
| [TeoriaMusical games](https://www.teoriamusical.com.es/en/games/) | Free browser games, no account | Singing games with mic tuning check, staff theory games, ear-training games | Game-focused, no persistent curriculum |
| [Academia Auditiva](https://github.com/lcarli/AcademiaAuditiva) | Open source (MIT), free platform | ~30 exercises: dictation, intervals, chords, inversions, functions, cadences, progressions, modes, rhythm pick/tap, staff exercises, sight-singing and singing back checked via mic; piano/guitar/violin; 26-step learning path; daily challenge; 3 languages (en/pt/fr-CA) | Open-source project (self-host or hosted instance); appears to be one developer's platform |
| [EarMaster](https://www.earmaster.com/) | Free version limited; paid All Access | 14 activities: mic singing/clapping, rhythm clapback/dictation, melodic dictation, progressions, cadences, adaptive questions, statistics, 23 languages incl. French | Free version only first 4 modules + interval/chord ID; paid and native app |
| [ToneSeed](https://toneseed.app/) | App (pricing not checked) | 15 exercise types, adaptive difficulty, spaced repetition, mic singing with live pitch feedback, statistics | Likely freemium/subscription; not verified free |
| [SightSing](https://sightsing.app/) | Free levels then subscription | Real-time mic grading, 18-level curriculum, rhythm and interval trainers | Not all free; sight-singing focus |
| [Better Ears](https://better-ears.mamp.info/en/) | Paid apps with free trial | 15 exercises, rhythm training, pitch detection, MIDI, stats | Paid |

## What this means for the project

The free/freemium market already covers:

- Identify / construct drills for notes, intervals, scales, chords
  (musictheory.net, ToneSavvy, Teoria, Musicca).
- Ear training incl. functional training, dictation and progressions
  (Teoria, ToneSavvy, EarMaster).
- Microphone-based singing and sight-singing feedback, even in the
  browser and on-device (440 Lab, Tonissimo, TeoriaMusical, Academia
  Auditiva, EarMaster, SightSing).
- Rhythm tapping and dictation (ToneSavvy, 440 Lab, EarMaster, Academia
  Auditiva).
- Progress tracking (Musicca, Teoria, EarMaster, ToneSeed) and even a
  trilingual open-source platform with a learning path (Academia Auditiva).

The remaining differentiators for Music Theory Master are narrow and should
be chosen deliberately:

- One coherent product linking **courses/notebook ↔ quiz ↔ explorer** with
  shared representations, rather than a collection of drill pages.
- A specific pedagogy/curriculum (e.g. French-speaking learners, singing
  from day one, linked representations, local-first data file).
- Multilingual FR/EN with English URLs, and local-first account model.
- The pleasure/learning value of building it yourself, or contributing to
  an existing open-source tool instead (e.g. Academia Auditiva, Tonissimo,
  440 Lab).

If none of those is worth the effort, using the free tools above is the
rational choice. This is a product-direction decision for the user.
