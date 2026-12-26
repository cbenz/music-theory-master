<script lang="ts">
	import { resolve } from '$app/paths';
	import AnswerButton from './AnswerButton.svelte';
	import BenchSection from './BenchSection.svelte';
	import GeneratedQuestionPreview from './GeneratedQuestionPreview.svelte';
	import ChordSelector from './ChordSelector.svelte';
	import NoteName from './NoteName.svelte';
	import NoteSelector from './NoteSelector.svelte';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import {
		buildPianoKeys,
		type RepresentationNote,
		type TimeScale
	} from './representations/piano-layout.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		createSpelledNote,
		notesInOctave,
		topicContentModules,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { topicTitle } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const sectionIds = [
		'bench-note-name',
		'bench-keyboard',
		'bench-piano-roll',
		'bench-staff',
		'bench-note-selector',
		'bench-chord-selector',
		'bench-answer-buttons',
		'bench-generated-questions',
		'bench-content-preview'
	] as const;
	type SectionId = (typeof sectionIds)[number];

	let expanded = $state<Record<SectionId, boolean>>({
		'bench-note-name': true,
		'bench-keyboard': true,
		'bench-piano-roll': true,
		'bench-staff': true,
		'bench-note-selector': true,
		'bench-chord-selector': true,
		'bench-answer-buttons': true,
		'bench-generated-questions': true,
		'bench-content-preview': true
	});

	function toggleSection(id: SectionId) {
		expanded[id] = !expanded[id];
	}

	function setAllSections(value: boolean) {
		for (const id of sectionIds) expanded[id] = value;
	}

	const notes = notesInOctave(4);
	const chromaticNotes = [
		createSpelledNote('C', 0, 4),
		createSpelledNote('C', 1, 4),
		createSpelledNote('D', 0, 4),
		createSpelledNote('D', 1, 4),
		createSpelledNote('E', 0, 4),
		createSpelledNote('F', 0, 4),
		createSpelledNote('F', 1, 4),
		createSpelledNote('G', 0, 4),
		createSpelledNote('G', 1, 4),
		createSpelledNote('A', 0, 4),
		createSpelledNote('A', 1, 4),
		createSpelledNote('B', 0, 4)
	];
	const staffNotes = notes.map((note) => ({
		id: note.id,
		name: note.name,
		octave: note.octave
	}));
	const noop = () => {};

	function noteFrom<T extends { id: string }>(list: readonly T[], id: string): T {
		const found = list.find((note) => note.id === id);
		if (!found) throw new Error(`Missing bench note ${id}`);
		return found;
	}

	const rollEvents = [
		{ note: noteFrom(notes, 'C4'), start: 0, duration: 1 },
		{ note: noteFrom(notes, 'E4'), start: 1, duration: 2 },
		{ note: noteFrom(notes, 'G4'), start: 2, duration: 1 }
	];
	const chromaticRollEvents = [
		{ note: noteFrom(chromaticNotes, 'C4'), start: 0, duration: 1 },
		{ note: noteFrom(chromaticNotes, 'C#4'), start: 1, duration: 1 },
		{ note: noteFrom(chromaticNotes, 'E4'), start: 2, duration: 2 },
		{ note: noteFrom(chromaticNotes, 'G4'), start: 4, duration: 1 }
	];

	const keyboardKeys = buildPianoKeys(notes, { allowAllKeys: true });
	const whiteKeyIds = keyboardKeys.whiteKeys.map((key) => key.id);
	const blackKeyIds = keyboardKeys.blackKeys.map((key) => key.id);

	let keyboardSelected = $state<string[]>(['C4']);
	let keyboardDisabled = $state(false);
	let keyboardReadonly = $state(false);
	let keyboardShowNoteNames = $state(true);
	let keyboardSelectionOrder = $state(false);
	let keyboardNaming = $state<NoteNaming>('letters');
	let keyboardHighlighted = $state<string[]>([]);
	let keyboardDisabledKeys = $state<string[]>([]);

	const keyboardHighlightedIds = $derived(keyboardHighlighted);
	const keyboardDisabledIds = $derived(keyboardDisabledKeys);

	function toggleKeyboardSelected(id: string) {
		keyboardSelected = keyboardSelected.includes(id)
			? keyboardSelected.filter((candidate) => candidate !== id)
			: [...keyboardSelected, id];
	}

	function toggleKeyboardHighlighted(id: string) {
		keyboardHighlighted = keyboardHighlighted.includes(id)
			? keyboardHighlighted.filter((candidate) => candidate !== id)
			: [...keyboardHighlighted, id];
	}

	function toggleKeyboardDisabled(id: string) {
		keyboardDisabledKeys = keyboardDisabledKeys.includes(id)
			? keyboardDisabledKeys.filter((candidate) => candidate !== id)
			: [...keyboardDisabledKeys, id];
	}

	let rollSelected = $state<string[]>(['E4']);
	let rollReadonly = $state(false);
	let rollDisabled = $state(false);
	let rollShowNoteNames = $state(true);
	let rollHighlight = $state(false);
	let rollNaming = $state<NoteNaming>('letters');
	let rollTimeScale = $state<TimeScale>('beats');

	const rollHighlightedIds = $derived(rollHighlight ? ['C4', 'G4'] : []);

	function toggleRollSelected(id: string) {
		rollSelected = rollSelected.includes(id)
			? rollSelected.filter((candidate) => candidate !== id)
			: [...rollSelected, id];
	}
</script>

<div class="flex flex-col gap-6" data-testid="visual-bench">
	<header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
		<div class="flex flex-col gap-2">
			<h1 class="text-2xl font-semibold tracking-tight">{m.bench_title()}</h1>
			<p class="text-sm text-muted-foreground">{m.bench_description()}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={() => setAllSections(true)}
				data-testid="bench-open-all"
			>
				{m.tree_open_all()}
			</Button>
			<Button
				variant="outline"
				size="sm"
				onclick={() => setAllSections(false)}
				data-testid="bench-close-all"
			>
				{m.tree_close_all()}
			</Button>
		</div>
	</header>

	<BenchSection
		id="bench-note-name"
		title={m.bench_note_name_title()}
		expanded={expanded['bench-note-name']}
		onToggle={() => toggleSection('bench-note-name')}
	>
		<div class="flex flex-col gap-2" data-testid="bench-note-name-letters">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_letters()}</h3>
			<div class="flex flex-wrap items-center gap-2 text-sm">
				{#each ['C', 'C#4', 'Db4', 'F#3', 'A4'] as note (note)}
					<span class="rounded-md border bg-card px-2 py-1">
						<NoteName {note} naming="letters" />
					</span>
				{/each}
			</div>
		</div>
		<div class="flex flex-col gap-2" data-testid="bench-note-name-solfege">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_solfege()}</h3>
			<div class="flex flex-wrap items-center gap-2 text-sm">
				{#each ['C', 'C#4', 'Db4', 'F#3', 'A4'] as note (note)}
					<span class="rounded-md border bg-card px-2 py-1">
						<NoteName {note} naming="solfege" />
					</span>
				{/each}
			</div>
		</div>
	</BenchSection>

	<BenchSection
		id="bench-keyboard"
		title={m.bench_keyboard_title()}
		expanded={expanded['bench-keyboard']}
		onToggle={() => toggleSection('bench-keyboard')}
	>
		<Card.Root
			class="gap-0 border-dashed bg-muted/30 shadow-none"
			data-testid="bench-keyboard-toolbar"
		>
			<Card.Content class="flex flex-col gap-3 p-3">
				<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.bench_state_toolbar()}
				</span>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={keyboardDisabled} data-testid="bench-key-disabled-switch" />
						<span>{m.bench_disabled()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={keyboardReadonly} data-testid="bench-key-readonly-switch" />
						<span>{m.bench_readonly()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={keyboardShowNoteNames} data-testid="bench-key-names-switch" />
						<span>{m.bench_show_note_names()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={keyboardSelectionOrder} data-testid="bench-key-order-switch" />
						<span>{m.bench_show_selection_order()}</span>
					</label>
				</div>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<div class="flex items-center gap-2">
						<span class="text-xs text-muted-foreground">{m.bench_note_naming()}</span>
						<ButtonGroup.Root aria-label={m.bench_note_naming()}>
							<Button
								variant={keyboardNaming === 'letters' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={keyboardNaming === 'letters'}
								onclick={() => (keyboardNaming = 'letters')}
								data-testid="bench-key-naming-letters"
							>
								{m.bench_letters()}
							</Button>
							<Button
								variant={keyboardNaming === 'solfege' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={keyboardNaming === 'solfege'}
								onclick={() => (keyboardNaming = 'solfege')}
								data-testid="bench-key-naming-solfege"
							>
								{m.bench_solfege()}
							</Button>
						</ButtonGroup.Root>
					</div>
				</div>
				<div class="flex flex-col gap-2" data-testid="bench-key-highlighted-picker">
					<span class="text-xs text-muted-foreground">{m.bench_highlighted_keys()}</span>
					<div class="flex flex-wrap gap-1" role="group" aria-label={m.bench_highlighted_keys()}>
						{#each chromaticNotes as note (note.id)}
							<Button
								variant="outline"
								size="sm"
								class={[
									'h-8 min-w-10 px-2 text-xs',
									keyboardHighlighted.includes(note.id)
										? 'border-amber-500 bg-amber-500/10 text-foreground ring-1 ring-amber-500/40'
										: ''
								]}
								aria-pressed={keyboardHighlighted.includes(note.id)}
								onclick={() => toggleKeyboardHighlighted(note.id)}
								data-testid={`bench-key-highlight-${note.id}`}
							>
								<NoteName note={note.name} naming={keyboardNaming} />
							</Button>
						{/each}
					</div>
				</div>
				<div class="flex flex-col gap-2" data-testid="bench-key-disabled-picker">
					<span class="text-xs text-muted-foreground">{m.bench_disabled_keys()}</span>
					<div class="flex flex-wrap gap-1" role="group" aria-label={m.bench_disabled_keys()}>
						{#each chromaticNotes as note (note.id)}
							<Button
								variant="outline"
								size="sm"
								class={[
									'h-8 min-w-10 px-2 text-xs',
									keyboardDisabledKeys.includes(note.id)
										? 'border-foreground/40 bg-muted text-muted-foreground'
										: ''
								]}
								aria-pressed={keyboardDisabledKeys.includes(note.id)}
								onclick={() => toggleKeyboardDisabled(note.id)}
								data-testid={`bench-key-disable-${note.id}`}
							>
								<NoteName note={note.name} naming={keyboardNaming} />
							</Button>
						{/each}
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_variant_interactive()}</h3>
			<PianoKeyboard
				{notes}
				allowAllKeys
				selectedIds={keyboardSelected}
				highlightedIds={keyboardHighlightedIds}
				disabledIds={keyboardDisabledIds}
				readonly={keyboardReadonly}
				disabled={keyboardDisabled}
				showNoteNames={keyboardShowNoteNames}
				noteNaming={keyboardNaming}
				showSelectionOrder={keyboardSelectionOrder}
				testIdPrefix="bench-key"
				containerTestId="bench-keyboard-live"
				onNoteSelect={(note: RepresentationNote) => toggleKeyboardSelected(note.id)}
			/>
		</div>
		<div class="grid gap-4 lg:grid-cols-2">
			<div class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">{m.bench_readonly()}</h3>
				<div data-testid="bench-keyboard-readonly">
					<PianoKeyboard
						{notes}
						highlightedIds={['E4']}
						readonly
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-readonly"
						containerTestId="bench-keyboard-readonly-piano"
					/>
				</div>
			</div>
			<div class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">{m.bench_disabled()}</h3>
				<div data-testid="bench-keyboard-disabled">
					<PianoKeyboard
						{notes}
						disabled
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-disabled"
						containerTestId="bench-keyboard-disabled-piano"
					/>
				</div>
			</div>
		</div>

		<div class="flex flex-col gap-3">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_states_title()}</h3>
			<div class="grid gap-4 lg:grid-cols-2">
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_selected_white()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						selectedIds={['C4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-selected-white"
						containerTestId="bench-keyboard-selected-white"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_selected_black()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						selectedIds={['C#4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-selected-black"
						containerTestId="bench-keyboard-selected-black"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_selected_combo()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						selectedIds={['C4', 'C#4', 'E4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-selected-combo"
						containerTestId="bench-keyboard-selected-combo"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_highlight_white()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						highlightedIds={['C4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-highlight-white"
						containerTestId="bench-keyboard-highlight-white"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_highlight_black()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						highlightedIds={['C#4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-highlight-black"
						containerTestId="bench-keyboard-highlight-black"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_highlight_combo()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						highlightedIds={['C4', 'E4', 'G4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-highlight-combo"
						containerTestId="bench-keyboard-highlight-combo"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">
						{m.bench_disable_black_keys()}
					</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						disabledIds={blackKeyIds}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-disable-black"
						containerTestId="bench-keyboard-disable-black"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">
						{m.bench_disable_white_keys()}
					</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						disabledIds={whiteKeyIds}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-disable-white"
						containerTestId="bench-keyboard-disable-white"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<h4 class="text-xs font-medium text-muted-foreground">{m.bench_disable_combo()}</h4>
					<PianoKeyboard
						{notes}
						allowAllKeys
						disabledIds={['C#4', 'D#4', 'E4', 'G4']}
						showNoteNames={keyboardShowNoteNames}
						noteNaming={keyboardNaming}
						testIdPrefix="bench-key-disable-combo"
						containerTestId="bench-keyboard-disable-combo"
					/>
				</div>
			</div>
		</div>
	</BenchSection>

	<BenchSection
		id="bench-piano-roll"
		title={m.bench_piano_roll_title()}
		expanded={expanded['bench-piano-roll']}
		onToggle={() => toggleSection('bench-piano-roll')}
	>
		<Card.Root
			class="gap-0 border-dashed bg-muted/30 shadow-none"
			data-testid="bench-piano-roll-toolbar"
		>
			<Card.Content class="flex flex-col gap-3 p-3">
				<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.bench_state_toolbar()}
				</span>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={rollShowNoteNames} data-testid="bench-roll-names-switch" />
						<span>{m.bench_show_note_names()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={rollReadonly} data-testid="bench-roll-readonly-switch" />
						<span>{m.bench_readonly()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={rollDisabled} data-testid="bench-roll-disabled-switch" />
						<span>{m.bench_disabled()}</span>
					</label>
					<label class="flex items-center gap-2 text-sm">
						<Switch bind:checked={rollHighlight} data-testid="bench-roll-highlight-switch" />
						<span>{m.bench_highlight()}</span>
					</label>
				</div>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<div class="flex items-center gap-2">
						<span class="text-xs text-muted-foreground">{m.bench_note_naming()}</span>
						<ButtonGroup.Root aria-label={m.bench_note_naming()}>
							<Button
								variant={rollNaming === 'letters' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={rollNaming === 'letters'}
								onclick={() => (rollNaming = 'letters')}
								data-testid="bench-roll-naming-letters"
							>
								{m.bench_letters()}
							</Button>
							<Button
								variant={rollNaming === 'solfege' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={rollNaming === 'solfege'}
								onclick={() => (rollNaming = 'solfege')}
								data-testid="bench-roll-naming-solfege"
							>
								{m.bench_solfege()}
							</Button>
						</ButtonGroup.Root>
					</div>
					<div class="flex items-center gap-2">
						<span class="text-xs text-muted-foreground">{m.bench_time_scale()}</span>
						<ButtonGroup.Root aria-label={m.bench_time_scale()}>
							<Button
								variant={rollTimeScale === 'seconds' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={rollTimeScale === 'seconds'}
								onclick={() => (rollTimeScale = 'seconds')}
								data-testid="bench-roll-scale-seconds"
							>
								{m.bench_scale_seconds()}
							</Button>
							<Button
								variant={rollTimeScale === 'beats' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={rollTimeScale === 'beats'}
								onclick={() => (rollTimeScale = 'beats')}
								data-testid="bench-roll-scale-beats"
							>
								{m.bench_scale_beats()}
							</Button>
							<Button
								variant={rollTimeScale === 'bars' ? 'default' : 'outline'}
								size="sm"
								aria-pressed={rollTimeScale === 'bars'}
								onclick={() => (rollTimeScale = 'bars')}
								data-testid="bench-roll-scale-bars"
							>
								{m.bench_scale_bars()}
							</Button>
						</ButtonGroup.Root>
					</div>
				</div>
			</Card.Content>
		</Card.Root>

		<div class="flex flex-col gap-2" data-testid="bench-roll-diatonic">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_variant_diatonic()}</h3>
			<PianoRoll
				{notes}
				bars={rollEvents}
				selectedIds={rollSelected}
				highlightedIds={rollHighlightedIds}
				readonly={rollReadonly}
				disabled={rollDisabled}
				showNoteNames={rollShowNoteNames}
				noteNaming={rollNaming}
				timeScale={rollTimeScale}
				testIdPrefix="bench-roll-cell"
				containerTestId="bench-roll-diatonic"
				onNoteSelect={(note: RepresentationNote) => toggleRollSelected(note.id)}
			/>
		</div>
		<div class="flex flex-col gap-2" data-testid="bench-roll-chromatic">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_variant_chromatic()}</h3>
			<PianoRoll
				notes={chromaticNotes}
				bars={chromaticRollEvents}
				selectedIds={rollSelected}
				highlightedIds={rollHighlightedIds}
				readonly={rollReadonly}
				disabled={rollDisabled}
				showNoteNames={rollShowNoteNames}
				noteNaming={rollNaming}
				timeScale={rollTimeScale}
				testIdPrefix="bench-roll-chromatic-cell"
				containerTestId="bench-roll-chromatic"
				onNoteSelect={(note: RepresentationNote) => toggleRollSelected(note.id)}
			/>
		</div>
	</BenchSection>

	<BenchSection
		id="bench-staff"
		title={m.bench_staff_title()}
		expanded={expanded['bench-staff']}
		onToggle={() => toggleSection('bench-staff')}
	>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_variant_interactive()}</h3>
			<StaffNotation
				notes={staffNotes}
				selectedIds={['C4']}
				containerTestId="bench-staff-live"
				onNoteSelect={noop}
			/>
		</div>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_readonly()}</h3>
			<StaffNotation
				notes={staffNotes}
				selectedIds={['E4']}
				readonly
				containerTestId="bench-staff-readonly"
			/>
		</div>
	</BenchSection>

	<BenchSection
		id="bench-note-selector"
		title={m.answer_control_note_selector()}
		expanded={expanded['bench-note-selector']}
		onToggle={() => toggleSection('bench-note-selector')}
	>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">
				{m.bench_note_selector_accidentals()}
			</h3>
			<NoteSelector allowAccidentals selected={{ name: 'C', accidental: 1 }} onSelect={noop} />
		</div>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_readonly()}</h3>
			<NoteSelector
				allowAccidentals
				readonly
				selected={{ name: 'D', accidental: 0 }}
				onSelect={noop}
				testIdPrefix="readonly"
			/>
		</div>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.bench_disabled()}</h3>
			<NoteSelector allowAccidentals disabled onSelect={noop} testIdPrefix="disabled" />
		</div>
	</BenchSection>

	<BenchSection
		id="bench-chord-selector"
		title={m.answer_control_chord_selector()}
		expanded={expanded['bench-chord-selector']}
		onToggle={() => toggleSection('bench-chord-selector')}
	>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.representation_keyboard()}</h3>
			<ChordSelector
				{notes}
				representation="keyboard"
				selectedIds={['C4', 'E4']}
				expectedIds={['C4', 'E4', 'G4']}
				testIdPrefix="bench-chord"
				onSelect={noop}
			/>
		</div>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.representation_staff()}</h3>
			<ChordSelector
				{notes}
				representation="staff"
				selectedIds={['C4']}
				readonly
				testIdPrefix="bench-chord-staff"
			/>
		</div>
		<div class="flex flex-col gap-2">
			<h3 class="text-sm font-medium text-muted-foreground">{m.representation_piano_roll()}</h3>
			<ChordSelector
				{notes}
				representation="piano-roll"
				selectedIds={['C4']}
				disabled
				testIdPrefix="bench-chord-roll"
			/>
		</div>
	</BenchSection>

	<BenchSection
		id="bench-answer-buttons"
		title={m.bench_answer_buttons_title()}
		expanded={expanded['bench-answer-buttons']}
		onToggle={() => toggleSection('bench-answer-buttons')}
	>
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
	</BenchSection>

	<GeneratedQuestionPreview
		expanded={expanded['bench-generated-questions']}
		showToggle
		onToggle={() => toggleSection('bench-generated-questions')}
	/>

	<BenchSection
		id="bench-content-preview"
		title={m.bench_content_preview_title()}
		expanded={expanded['bench-content-preview']}
		onToggle={() => toggleSection('bench-content-preview')}
	>
		<p class="text-sm text-muted-foreground">{m.bench_content_preview_description()}</p>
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
	</BenchSection>
</div>
