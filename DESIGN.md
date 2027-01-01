---
name: Music Theory Master
description: A calm, practical music-theory notebook that runs in the browser on phone and desktop.
colors:
  ink-navy: 'oklch(0.24 0.04 265)'
  ink-navy-foreground: 'oklch(0.985 0.003 248)'
  mist-background: 'oklch(0.985 0.005 240)'
  deep-slate: 'oklch(0.2 0.03 260)'
  white-surface: 'oklch(1 0 0)'
  fog-neutral: 'oklch(0.95 0.012 250)'
  slate-muted: 'oklch(0.5 0.03 258)'
  sky-wash-accent: 'oklch(0.93 0.03 250)'
  alert-red: 'oklch(0.58 0.22 27)'
  hairline-border: 'oklch(0.9 0.012 255)'
  focus-blue: 'oklch(0.65 0.08 255)'
  night-background: 'oklch(0.16 0.02 260)'
  night-surface: 'oklch(0.21 0.025 260)'
  night-foreground: 'oklch(0.97 0.005 250)'
  night-muted: 'oklch(0.72 0.02 255)'
  night-border: 'oklch(0.32 0.02 260)'
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '2.25rem'
    fontWeight: 600
    lineHeight: '1.11'
    letterSpacing: '-0.025em'
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '1.875rem'
    fontWeight: 600
    lineHeight: '1.2'
    letterSpacing: '-0.025em'
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: '1.2'
    letterSpacing: '-0.025em'
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: '1.5'
    letterSpacing: '0em'
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 500
    lineHeight: '1.4'
    letterSpacing: '0em'
  caption:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: '1.4'
    letterSpacing: '0em'
rounded:
  sm: '0.5rem'
  md: '0.625rem'
  lg: '0.75rem'
  xl: '1rem'
  full: '9999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '16px'
  lg: '24px'
  xl: '32px'
components:
  button-primary:
    backgroundColor: '{colors.ink-navy}'
    textColor: '{colors.ink-navy-foreground}'
    rounded: '{rounded.md}'
    height: '36px'
    padding: '8px 16px'
  button-outline:
    backgroundColor: '{colors.white-surface}'
    textColor: '{colors.deep-slate}'
    rounded: '{rounded.md}'
    height: '36px'
    padding: '8px 16px'
  answer-button:
    backgroundColor: '{colors.white-surface}'
    textColor: '{colors.deep-slate}'
    rounded: '{rounded.lg}'
    height: '40px'
    padding: '0 12px'
  card:
    backgroundColor: '{colors.white-surface}'
    textColor: '{colors.deep-slate}'
    rounded: '{rounded.xl}'
    padding: '24px'
  input:
    backgroundColor: '{colors.white-surface}'
    textColor: '{colors.deep-slate}'
    rounded: '{rounded.md}'
    height: '36px'
    padding: '4px 12px'
  nav-header:
    backgroundColor: '{colors.white-surface}'
    textColor: '{colors.deep-slate}'
    padding: '12px 16px'
---

# Design System: Music Theory Master

## Overview

**Creative North Star: "The Practice Notebook"**

The interface is a calm study surface built around the object being practised. Cards and rows carry the curriculum; the background stays quiet with a soft radial wash; controls are close to the keyboard, staff or note picker they act on. The visual language borrows from shadcn-svelte: neutral surfaces, one dark ink accent, fine borders, small radii shifts and restrained shadows.

This is a v3 record. It keeps the incumbent tokens in `src/routes/layout.css` and translates the v3 product into visual rules: one stable navigation shell, a readable Section and Topic tree, passive Representation views, orchestrated Answer controls, a single star pattern for Favorites and a responsive mobile-and-desktop layout. It is the shared source for Impeccable `shape`, `audit` and `adapt` passes during the v3 build.

**Key Characteristics:**

- Quiet warm-cool neutral canvas with one ink-navy action color.
- Content-first cards and rows separated by fine borders and soft shadows.
- Compact controls with clear selected, correct, incorrect and disabled states.
- One icon family (Lucide), one brand mark and one generic user avatar.
- Mobile and desktop share the same information hierarchy.

## Colors

A near-white mist canvas, white surfaces and ink-navy primary, with emerald, amber and red reserved for status and answer feedback. Tokens live in `src/routes/layout.css`; dark mode swaps the same roles for night surfaces.

### Primary

- **Ink Navy** (`oklch(0.24 0.04 265)`): primary buttons, active controls, the user menu trigger border and strong text actions. Its foreground is **Paper** (`oklch(0.985 0.003 248)`).
- **Focus Blue** (`oklch(0.65 0.08 255)`): `focus-visible` borders and rings, with a translucent ring around focused controls.

### Neutral

- **Mist** (`oklch(0.985 0.005 240)`): page background in light mode, with two soft radial gradients at the top corners.
- **White** (`oklch(1 0 0)`): cards, popovers, dropdown menus and input surfaces.
- **Deep Slate** (`oklch(0.2 0.03 260)`): primary text on light surfaces.
- **Fog** (`oklch(0.95 0.012 250)`): secondary and muted surfaces, hover backgrounds and badges.
- **Slate** (`oklch(0.5 0.03 258)`): descriptions, captions and metadata.
- **Hairline** (`oklch(0.9 0.012 255)`): borders, separators and input outlines.
- **Alert Red** (`oklch(0.58 0.22 27)`): destructive actions, errors and storage warnings.

### Piano key states

- **White key pressed** (`--piano-key-white-pressed`): the neutral surface a white key takes while held down, distinct from the blue selection ring and the amber highlight ring.
- **Black key pressed** (`--piano-key-black-pressed`): the matching pressed surface for black keys.
- **Pressed shadow** (`--piano-key-pressed-shadow`): the inset shadow that makes a held key read as depressed. Keys never translate when pressed; the surface and inset shadow carry the state.

### Status and feedback tones

These are role colors rather than theme tokens, drawn from the Tailwind palette already used by components:

- **Done** and **correct** answers: emerald (`emerald-600` dot and border, `emerald-50` / `emerald-900` feedback surface in light mode).
- **In-progress** and **highlight**: amber (`amber-500` dot and border, `amber-500/10` highlight fill).
- **Incorrect** answers: red (`red-600` border, `red-50` / `red-900` feedback surface in light mode).
- **Not started**: muted slate at low opacity.

### Named Rules

**The Status Color Rule.** Emerald, amber and red mean status or answer feedback; never use them as decoration or for navigation accents.

**The Quiet Canvas Rule.** The page background carries only the fixed radial wash; content sits on bordered cards, rows or the open canvas, not on stacked colored panels.

## Typography

**Display / Body / Label Fonts:** system UI sans stack (`ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`). No webfont is loaded; the app stays fast and offline.

### Hierarchy

- **Display** (600, 2.25rem, tight tracking): landing or home hero title where a page has one; not used inside cards.
- **Headline** (600, 1.875rem, tight tracking): page titles such as a Section or Topic name.
- **Title** (600, 1.25rem, tight tracking): card titles and quiz or tutorial headings.
- **Body** (400, 1rem, 1.5 line-height): instructions, questions and prose blocks.
- **Label** (500, 0.875rem): buttons, tabs, navigation items and compact metadata.
- **Caption** (400, 0.75rem): descriptions, step counts, breadcrumbs and footers.

### Named Rules

**The One Weight Rule.** Headings use weight 600 and tracking-tight; body stays 400; labels use 500. Do not add extra weights for emphasis.

## Layout

- The application shell in `src/routes/+layout.svelte` is a sticky top bar, a centered `max-w-5xl` main column with `px-4` and vertical padding `py-8 sm:py-10`, and a footer. The header contains the logo link to `/`, the language dropdown and the user menu (Favoris, À revoir, Réglages).
- The home at `/` is a vertical stack of collapsible Section cards with ordered Topic rows and three calls to action. Each Section and Topic has its own page; back controls sit above the breadcrumb. Explore activities live on Section rows and pages in a dropdown.
- Spacing follows the Tailwind 4px base: 4px inside tight groups, 8px between related controls, 16px between content blocks, 24px inside cards, 32px between page sections.
- **Responsive mobile and desktop:** every screen must work on a phone and on a desktop browser. Sections and Topic rows must keep their names and descriptions readable at narrow widths, controls must wrap instead of overflowing, tables and piano-style surfaces must scroll or shrink within their container, and no page may scroll horizontally. Touch targets on Phone widths stay at least 40px tall where they are actionable (AnswerButton is 40px tall with a 44px minimum width). Check the layout at a narrow mobile viewport and a wide desktop viewport. This requirement is a design rule, recorded in `docs/definition-of-done.md` as well; it is not an ADR.
- Breakpoints follow Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px. The layout is mobile-first; `sm:` adds horizontal footer and label behavior, not a separate desktop product.

## Elevation & Depth

Elevation comes from fine borders and small shadows, with the radial page wash providing the only background depth.

**Shadow Vocabulary**

- `shadow-xs`: outline, secondary and input controls at rest.
- `shadow-sm`: cards and primary buttons.
- `shadow-md`: dropdown menus and popovers.
- `shadow-lg`: modal alert dialogs.
- Sticky header: bordered `bg-background/85` with `backdrop-blur`.

### Named Rules

**The Border First Rule.** Reach for a hairline border and tonal surface before adding a shadow. Shadows mark overlays and cards, not every container.

## Shapes

- Base radius token is `--radius: 0.75rem` (12px). Derived steps: `sm` 8px, `md` 10px, `lg` 12px, `xl` 16px.
- Cards use `xl` (16px); buttons, inputs, dropdowns and popovers use `md` (10px); answer buttons and dialogs use `lg` (12px); avatars and switch tracks use `full`.
- Borders are 1px hairlines. Selection uses a border-and-fill pair rather than a thick outline.
- The brand mark is a Lucide MusicIcon in a rounded square, reused for the header, favicon and PWA icons. Icons are Lucide line icons at 16px inside controls and 20–24px in standalone actions.

## Components

**Buttons** — character: compact, calm, clear. Use shadcn-svelte `Button` variants (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`) and sizes (`sm` 32px, `default` 36px, `lg` 40px, icon 36px). Primary is ink navy on paper; outline is white on hairline with accent hover. Focus uses the focus-blue ring; disabled uses 50% opacity.

**AnswerButton** — character: tactile and readable. A 40px tall, 12px radius outline button used for note names, accidentals, choices and chord qualities. Tones: default (card surface), selected (ink border plus sky wash), correct (emerald), incorrect (red). Hover shifts border and accent fill. Keep the tone mapping in one place.

**Cards** — character: quiet grouping. White surface, 16px radius, hairline border, `shadow-sm`, 24px padding; header stacks title and description with 6px gap. Use cards for Section blocks, tutorial steps, question cards, recap rows and dialogs on pages.

**Inputs and selectors** — character: familiar and compact. 36px tall, 10px radius, transparent or white surface, hairline border, focus ring. Use native selects where appropriate, sliders with `accent-primary`, switches with ink track when checked. Labels sit above controls with a caption or label size.

**Navigation** — character: predictable. Sticky top bar with brand logo linking to `/`, language dropdown and user menu trigger (generic user silhouette, not an emoji or note glyph). The user menu contains Favoris, À revoir (with due count badge) and Réglages. Back control sits above the breadcrumb on inner pages and uses `?highlight=` to return to and highlight the owning Topic. Breadcrumbs use the shadcn breadcrumb primitives.

**Overlays** — character: crisp and dismissible. Dropdowns and popovers use white surface, 10px radius, hairline border, `shadow-md`. Alert dialogs use 12px radius, `shadow-lg`, centered on a dimmed overlay. The flag/report dialog uses the same dialog pattern and includes the copyable GitHub context block.

**Representations** — character: passive and consistent. PianoKeyboard, PianoRoll, staff notation, note names and solfège render the musical object with the `disabled`, `selectable` and `editable` capabilities and no selection logic of their own. One PianoKeyboard, one PianoRoll, one NoteSelector and one ChordSelector are shared across Tutorials, Explore, Quizzes and Review, validated on the visual bench. Piano roll is used for pitch-by-time displays; single-note answers use NoteSelector with note-name and accidental buttons. Black-key labels include accidentals. Avoid showing three representations when one or two communicate the question.

**Answer controls** — character: focused. NoteSelector, ChordSelector and tapping or writing controls own selection, validation and feedback. They render one compatible Representation through the domain compatibility matrix and may self-validate or expose a validate action. Audio-only prompts gate the control until playback finishes, except note dictations, which stay editable before listening. Non-dictation multi-note prompts offer per-note playback plus replay-all; dictation prompts offer whole-sequence replay only (ADR 0019), while the learner's written answer can still be replayed value by value or as a player. Note dictation prompts include a stop control, and a validated answer becomes read-only with gray dashed expected notes, red wrong notes and a red incorrect frame or a green correct frame. Clicking an answer note or pitch-row label is silent while the prompt melody plays. Tapping controls share one pad, treat `J` as the tap shortcut and use the shared time rule and staff feedback geometry: recorded taps are coloured continuously from green through yellow to red by timing error, with a left-to-right playhead; memory timing hides the prompt and its staff targets while the learner taps. Multi-measure staff lines show internal barlines and ties, never a tie at a segment boundary. An octave-match reference slider is read-only (`disabled` with `aria-readonly`) and plays its reference note through the dedicated play button beside the readout.

**Quiz and Tutorial surfaces** — character: notebook-like. Tutorial Steps mix text blocks, non-interactive illustrations with rendering parameters and interactive blocks, with at most one checkpoint and a `Passer` action. Quiz questions omit the type label above the prompt; the recap shows the readable type label derived from object, Perception, Production and format. Answer feedback uses AnswerButton tones and keeps `Suivant` enabled after a wrong first attempt. End-of-quiz recap uses collapsible rows. Score is shown on 10.

**Star and Favorites** — character: single pattern. The star control sits at the top right of the Custom quiz builder and session, and on starred Topic rows. Favorites page separates starred Topics and starred Custom quizzes. Unstarring deletes a Custom quiz configuration.

**Visual bench** — character: working surface. The `/bench` preview route renders PianoKeyboard, PianoRoll, NoteSelector, ChordSelector, staff, AnswerButton tones, question/step states and interactive dictation prompt, answer and feedback variants across their axes so drift is visible before release. It is a tool, not a learner-facing page.

## Do's and Don'ts

### Do:

- **Do** use the tokens in `src/routes/layout.css` and shadcn-svelte primitives; keep the OKLCH values as the canonical color source.
- **Do** use Lucide icons and the Music Theory Assistant brand mark; keep labels and aria-labels localized through Paraglide.
- **Do** check every screen at mobile and desktop widths and keep names and descriptions readable.
- **Do** use one shared PianoKeyboard, PianoRoll, NoteSelector and ChordSelector; keep Representation components passive and put answer logic in Answer controls.
- **Do** use the status colors only for status and answer feedback, and keep `Suivant` enabled after an incorrect first attempt.
- **Do** follow the definition of done in `docs/definition-of-done.md`, including the responsive requirement recorded here.

### Don't:

- **Don't** hardcode visible English or French strings, or add a second localization system.
- **Don't** duplicate business components or fork a piano keyboard, piano roll or selector for one screen.
- **Don't** use emoji or Unicode symbols as interface icons, and don't use a note glyph as the user avatar.
- **Don't** introduce a new accent color, webfont or heavy shadow without updating this file and `PRODUCT.md`.
- **Don't** record the responsive requirement as an ADR; it stays a design rule in this file and the definition of done.
- **Don't** show a representation set the question cannot express or use the piano roll as a single-note picker.
