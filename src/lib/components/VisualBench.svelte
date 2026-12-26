<script lang="ts">
	import { resolve } from '$app/paths';
	import AnswerButton from './AnswerButton.svelte';
	import GeneratedQuestionPreview from './GeneratedQuestionPreview.svelte';
	import ChordSelector from './ChordSelector.svelte';
	import NoteSelector from './NoteSelector.svelte';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import { notesInOctave, topicContentModules } from '#lib/domain/index.ts';
	import { topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const notes = notesInOctave(4);
	const staffNotes = notes.map((note) => ({
		id: note.id,
		name: note.name,
		octave: note.octave
	}));
	const noop = () => {};
	const rollEvents = [
		{ note: notes.find((note) => note.id === 'C4')!, start: 0, duration: 1 },
		{ note: notes.find((note) => note.id === 'E4')!, start: 1, duration: 2 },
		{ note: notes.find((note) => note.id === 'G4')!, start: 2, duration: 1 }
	];
</script>

<div class="flex flex-col gap-8" data-testid="visual-bench">
	<header class="flex flex-col gap-2">
		<h1 class="text-2xl font-semibold tracking-tight">{m.bench_title()}</h1>
		<p class="text-sm text-muted-foreground">{m.bench_description()}</p>
	</header>

	<section class="flex flex-col gap-3 rounded-xl border bg-card p-4" data-testid="bench-keyboard">
		<h2 class="text-lg font-semibold">{m.bench_keyboard_title()}</h2>
		<PianoKeyboard
			{notes}
			selectedIds={['C4']}
			testIdPrefix="bench-key"
			containerTestId="bench-keyboard-live"
			onNoteSelect={noop}
		/>
		<h3 class="text-sm font-medium text-muted-foreground">{m.bench_readonly()}</h3>
		<div data-testid="bench-keyboard-readonly">
			<PianoKeyboard {notes} selectedIds={['E4']} readonly testIdPrefix="bench-key-readonly" />
		</div>
		<h3 class="text-sm font-medium text-muted-foreground">{m.bench_disabled()}</h3>
		<div data-testid="bench-keyboard-disabled">
			<PianoKeyboard {notes} selectedIds={['G4']} disabled testIdPrefix="bench-key-disabled" />
		</div>
	</section>

	<section class="flex flex-col gap-3 rounded-xl border bg-card p-4" data-testid="bench-piano-roll">
		<h2 class="text-lg font-semibold">{m.bench_piano_roll_title()}</h2>
		<PianoRoll
			{notes}
			bars={rollEvents}
			selectedIds={['E4']}
			showNoteNames
			testIdPrefix="bench-roll-cell"
			onNoteSelect={noop}
		/>
		<PianoRoll
			{notes}
			selectedIds={['D4']}
			readonly
			showNoteNames
			testIdPrefix="bench-roll-readonly"
		/>
		<PianoRoll
			{notes}
			selectedIds={['D4']}
			disabled
			showNoteNames
			testIdPrefix="bench-roll-disabled"
		/>
	</section>

	<section class="flex flex-col gap-3 rounded-xl border bg-card p-4" data-testid="bench-staff">
		<h2 class="text-lg font-semibold">{m.bench_staff_title()}</h2>
		<StaffNotation
			notes={staffNotes}
			selectedIds={['C4']}
			containerTestId="bench-staff-live"
			onNoteSelect={noop}
		/>
		<StaffNotation
			notes={staffNotes}
			selectedIds={['E4']}
			readonly
			containerTestId="bench-staff-readonly"
		/>
	</section>

	<section
		class="flex flex-col gap-3 rounded-xl border bg-card p-4"
		data-testid="bench-note-selector"
	>
		<h2 class="text-lg font-semibold">{m.answer_control_note_selector()}</h2>
		<NoteSelector allowAccidentals selected={{ name: 'C', accidental: 1 }} onSelect={noop} />
		<NoteSelector
			allowAccidentals
			readonly
			selected={{ name: 'D', accidental: 0 }}
			onSelect={noop}
			testIdPrefix="readonly"
		/>
		<NoteSelector allowAccidentals disabled onSelect={noop} testIdPrefix="disabled" />
	</section>

	<section
		class="flex flex-col gap-3 rounded-xl border bg-card p-4"
		data-testid="bench-chord-selector"
	>
		<h2 class="text-lg font-semibold">{m.answer_control_chord_selector()}</h2>
		<ChordSelector
			{notes}
			representation="keyboard"
			selectedIds={['C4', 'E4']}
			expectedIds={['C4', 'E4', 'G4']}
			testIdPrefix="bench-chord"
			onSelect={noop}
		/>
		<ChordSelector
			{notes}
			representation="staff"
			selectedIds={['C4']}
			readonly
			testIdPrefix="bench-chord-staff"
		/>
		<ChordSelector
			{notes}
			representation="piano-roll"
			selectedIds={['C4']}
			disabled
			testIdPrefix="bench-chord-roll"
		/>
	</section>

	<section
		class="flex flex-col gap-3 rounded-xl border bg-card p-4"
		data-testid="bench-answer-buttons"
	>
		<h2 class="text-lg font-semibold">{m.bench_answer_buttons_title()}</h2>
		<div class="flex flex-wrap gap-2">
			<AnswerButton tone="default">{m.bench_answer_button_default()}</AnswerButton>
			<AnswerButton tone="selected">{m.bench_answer_button_selected()}</AnswerButton>
			<AnswerButton tone="correct" data-testid="bench-answer-button-correct">
				{m.bench_answer_button_correct()}
			</AnswerButton>
			<AnswerButton tone="incorrect" data-testid="bench-answer-button-incorrect">
				{m.bench_answer_button_incorrect()}
			</AnswerButton>
			<AnswerButton disabled>{m.bench_answer_button_disabled()}</AnswerButton>
		</div>
	</section>

	<GeneratedQuestionPreview />

	<section
		class="flex flex-col gap-3 rounded-xl border bg-card p-4"
		data-testid="bench-content-preview"
	>
		<header class="flex flex-col gap-1">
			<h2 class="text-lg font-semibold">{m.bench_content_preview_title()}</h2>
			<p class="text-sm text-muted-foreground">{m.bench_content_preview_description()}</p>
		</header>
		<ul class="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
			{#each topicContentModules as module (module.id)}
				<li>
					<a
						href={resolve('/bench/topics/[topicId]', { topicId: module.id })}
						class="text-primary underline-offset-4 hover:underline"
						data-testid="bench-content-preview-link"
					>
						{topicTitle(module)}
					</a>
				</li>
			{/each}
		</ul>
	</section>
</div>
