<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import { untrack } from 'svelte';
	import { ArrowRight, Play } from '@lucide/svelte';
	import { getAudioPort } from '#lib/audio/ports.ts';
	import IntervalRepresentation from '#lib/components/IntervalRepresentation.svelte';
	import {
		INTERVAL_NATURES,
		NOTE_NAMES,
		constructInterval,
		createSpelledNote,
		identifyInterval,
		intervalNatureFromId,
		intervalNatureId,
		intervalSemitones,
		normalizeRepresentation,
		normalizeRepresentationList,
		parseSpelledNoteName,
		resolveRepresentation,
		spelledNoteFromId,
		type IntervalNature,
		type NoteNaming,
		type Representation,
		type RepresentationSpec,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import { intervalNatureLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const audio = getAudioPort();
	const DEFAULT_NATURE: IntervalNature = { number: 3, quality: 'major' };

	let {
		mode = 'identify',
		representations,
		requiresNotation = false,
		hideStaff = false,
		representation: controlledRepresentation = null,
		activeRepresentations = undefined,
		initialNatureId = 'major-third',
		initialRootNoteId = 'C4',
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		class: className = ''
	}: {
		mode?: 'identify' | 'construct';
		representations: RepresentationSpec;
		requiresNotation?: boolean;
		hideStaff?: boolean;
		representation?: Representation | null;
		activeRepresentations?: Representation[];
		initialNatureId?: string;
		initialRootNoteId?: string;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		class?: string;
	} = $props();

	const visibleRepresentations = $derived.by((): Representation[] => {
		if (activeRepresentations && activeRepresentations.length > 0) {
			return normalizeRepresentationList(activeRepresentations);
		}
		if (controlledRepresentation) return [normalizeRepresentation(controlledRepresentation)];
		return [resolveRepresentation(representations, { hideStaff, requiresNotation })];
	});

	function naturalOctave(): SpelledNote[] {
		return NOTE_NAMES.map((name) => createSpelledNote(name, 0, 4));
	}

	function chromaticOctave(): SpelledNote[] {
		return [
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
	}

	const selectableNotes = $derived(
		visibleRepresentations.some(
			(representation) => representation === 'keyboard' || representation === 'chromatic-circle'
		)
			? chromaticOctave()
			: naturalOctave()
	);

	// Identify state
	let selection = $state<SpelledNote[]>([]);

	const selectedIds = $derived(selection.map((note) => note.id));
	const orderedPair = $derived(
		selection.length === 2 ? [...selection].sort((left, right) => left.midi - right.midi) : []
	);
	const identifiedNature = $derived(
		orderedPair.length === 2 ? identifyInterval(orderedPair[0], orderedPair[1]) : undefined
	);

	function selectNote(note: SpelledNote) {
		audio.playFrequencyHz(note.frequencyHz);
		if (selection.length === 0) {
			selection = [note];
		} else if (selection.length === 1) {
			selection = [selection[0], note];
		} else {
			selection = [note];
		}
	}

	function clearSelection() {
		selection = [];
	}

	function playIdentified() {
		if (orderedPair.length === 2) {
			audio.playFrequencySequence(orderedPair.map((note) => note.frequencyHz));
		}
	}

	// Construct state
	function initialNature(): IntervalNature {
		return intervalNatureFromId(initialNatureId) ?? DEFAULT_NATURE;
	}

	let natureId = $state(untrack(() => intervalNatureId(initialNature())));
	let rootInput = $state(untrack(() => initialRootNoteId));

	function parseRootNote(value: string): SpelledNote | undefined {
		const trimmed = value.trim();
		if (!trimmed) return undefined;
		const normalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
		const fromId = spelledNoteFromId(normalized);
		if (fromId) return fromId;
		const parsed = parseSpelledNoteName(normalized);
		return parsed ? createSpelledNote(parsed.letter, parsed.accidental, 4) : undefined;
	}

	const nature = $derived(intervalNatureFromId(natureId) ?? DEFAULT_NATURE);
	const rootNote = $derived(parseRootNote(rootInput));
	const constructedNotes = $derived(
		rootNote ? [rootNote, constructInterval(rootNote, nature)] : []
	);
	const constructedIds = $derived(constructedNotes.map((note) => note.id));
	const constructedTarget = $derived(constructedNotes[1]);

	function playConstructedWith(nextNatureId: string, nextRootInput: string) {
		const nextNature = intervalNatureFromId(nextNatureId) ?? DEFAULT_NATURE;
		const nextRoot = parseRootNote(nextRootInput);
		if (!nextRoot) return;
		const target = constructInterval(nextRoot, nextNature);
		audio.playFrequencySequence([nextRoot.frequencyHz, target.frequencyHz]);
	}

	function changeNature(event: Event) {
		const value = (event.currentTarget as HTMLSelectElement).value;
		natureId = value;
		playConstructedWith(value, rootInput);
	}

	function inputRoot(event: Event) {
		rootInput = (event.currentTarget as HTMLInputElement).value;
	}

	function changeRoot(event: Event) {
		rootInput = (event.currentTarget as HTMLInputElement).value;
		playConstructedWith(natureId, rootInput);
	}

	function playConstructed() {
		if (constructedNotes.length === 2) {
			audio.playFrequencySequence(constructedNotes.map((note) => note.frequencyHz));
		}
	}
</script>

<div class={['flex flex-col gap-5', className]}>
	{#if mode === 'identify'}
		<p class="text-sm text-muted-foreground" data-testid="interval-identify-hint">
			{m.interval_identify_hint()}
		</p>

		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each visibleRepresentations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<IntervalRepresentation
						{representation}
						notes={selectableNotes}
						{selectedIds}
						interactive
						showNoteNames={true}
						{noteNaming}
						{globalKeyboardNoteNames}
						{keyboardNoteNamesOverride}
						onNoteSelect={selectNote}
					/>
				</section>
			{/each}
		</div>

		<div
			class="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4"
			data-testid="interval-identify-panel"
		>
			{#if selection.length === 0}
				<p class="text-sm text-muted-foreground">{m.interval_identify_prompt()}</p>
			{:else if selection.length === 1}
				<div class="flex flex-wrap items-center gap-3 text-sm">
					<span class="text-muted-foreground">{m.interval_identify_first_note()}</span>
					<span
						class="rounded-full border bg-card px-2.5 py-0.5 font-semibold"
						data-testid="interval-identify-first"
					>
						<NoteName note={selection[0].id} naming={noteNaming} />
					</span>
				</div>
				<p class="text-sm text-muted-foreground">{m.interval_identify_second_prompt()}</p>
			{:else}
				<div class="flex flex-wrap items-center gap-4 text-sm">
					<div class="flex items-center gap-2">
						<span class="text-muted-foreground">{m.interval_identify_first_note()}</span>
						<span
							class="rounded-full border bg-card px-2.5 py-0.5 font-semibold"
							data-testid="interval-identify-first"
						>
							{#if orderedPair[0]}<NoteName note={orderedPair[0].id} naming={noteNaming} />{/if}
						</span>
					</div>
					<div class="flex items-center gap-2">
						<span class="text-muted-foreground">{m.interval_identify_second_note()}</span>
						<span
							class="rounded-full border bg-card px-2.5 py-0.5 font-semibold"
							data-testid="interval-identify-second"
						>
							{#if orderedPair[1]}<NoteName note={orderedPair[1].id} naming={noteNaming} />{/if}
						</span>
					</div>
					<div class="flex items-baseline gap-2">
						<span class="text-muted-foreground">{m.interval_identify_result_label()}</span>
						{#if identifiedNature}
							<span
								class="text-lg font-semibold"
								data-testid="interval-identify-result"
								data-interval-id={intervalNatureId(identifiedNature)}
							>
								{intervalNatureLabel(identifiedNature)}
							</span>
							<span class="text-xs text-muted-foreground tabular-nums">
								{intervalSemitones(identifiedNature)}
								{m.interval_semitones_label().toLowerCase()}
							</span>
						{:else}
							<span class="text-sm text-muted-foreground" data-testid="interval-identify-result">
								{m.interval_identify_unsupported()}
							</span>
						{/if}
					</div>
				</div>
			{/if}

			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
					disabled={orderedPair.length !== 2}
					data-testid="interval-identify-play"
					onclick={playIdentified}
				>
					<Play class="h-4 w-4" aria-hidden="true" />
					{m.interval_identify_play()}
				</button>
				<button
					type="button"
					class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
					disabled={selection.length === 0}
					data-testid="interval-identify-reset"
					onclick={clearSelection}
				>
					{m.interval_identify_reset()}
				</button>
			</div>
		</div>
	{:else}
		<div class="grid gap-3 sm:grid-cols-2">
			<label class="flex flex-col gap-1.5 text-sm">
				<span class="font-medium">{m.interval_construct_nature_label()}</span>
				<select
					class="h-10 rounded-md border bg-card px-3 text-sm"
					value={natureId}
					data-testid="interval-nature-select"
					onchange={changeNature}
				>
					{#each INTERVAL_NATURES as option (intervalNatureId(option))}
						<option value={intervalNatureId(option)}>{intervalNatureLabel(option)}</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1.5 text-sm">
				<span class="font-medium">{m.interval_construct_root_label()}</span>
				<input
					type="text"
					class="h-10 rounded-md border bg-card px-3 text-sm"
					value={rootInput}
					list="interval-root-suggestions"
					autocomplete="off"
					spellcheck="false"
					data-testid="interval-root-input"
					oninput={inputRoot}
					onchange={changeRoot}
				/>
				<datalist id="interval-root-suggestions">
					<option value="C4"></option>
					<option value="C#4"></option>
					<option value="Db4"></option>
					<option value="D4"></option>
					<option value="Eb4"></option>
					<option value="E4"></option>
					<option value="F4"></option>
					<option value="F#4"></option>
					<option value="G4"></option>
					<option value="Ab4"></option>
					<option value="A4"></option>
					<option value="Bb4"></option>
					<option value="B4"></option>
				</datalist>
				<span class="text-xs text-muted-foreground">{m.interval_construct_root_hint()}</span>
			</label>
		</div>

		{#if !rootNote}
			<p class="text-sm font-medium text-destructive" data-testid="interval-construct-error">
				{m.interval_construct_invalid_root()}
			</p>
		{:else}
			<div class="flex flex-col gap-3" data-testid="synchronized-representations">
				{#each visibleRepresentations as representation (representation)}
					<section
						class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
						data-representation={representation}
						data-testid={`synchronized-representation-${representation}`}
					>
						<IntervalRepresentation
							{representation}
							notes={constructedNotes}
							selectedIds={constructedIds}
							interactive={false}
							showNoteNames={true}
							{noteNaming}
							{globalKeyboardNoteNames}
							{keyboardNoteNamesOverride}
						/>
					</section>
				{/each}
			</div>
		{/if}

		<div
			class="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4"
			data-testid="interval-construct-panel"
		>
			{#if constructedTarget && rootNote}
				<div class="flex flex-wrap items-center gap-4 text-sm">
					<span class="text-muted-foreground">{m.interval_construct_result()}</span>
					<span
						class="rounded-full border bg-card px-2.5 py-0.5 font-semibold"
						data-testid="interval-construct-root"
					>
						<NoteName note={rootNote.id} naming={noteNaming} />
					</span>
					<ArrowRight class="h-4 w-4 text-muted-foreground" aria-hidden="true" />
					<span
						class="rounded-full border bg-primary px-2.5 py-0.5 font-semibold text-primary-foreground"
						data-testid="interval-construct-target"
					>
						<NoteName note={constructedTarget.id} naming={noteNaming} />
					</span>
					<span class="font-medium" data-testid="interval-construct-nature">
						{intervalNatureLabel(nature)}
					</span>
				</div>
			{/if}
			<div>
				<button
					type="button"
					class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
					disabled={!rootNote}
					data-testid="interval-construct-play"
					onclick={playConstructed}
				>
					<Play class="h-4 w-4" aria-hidden="true" />
					{m.interval_construct_play()}
				</button>
			</div>
		</div>
	{/if}
</div>
