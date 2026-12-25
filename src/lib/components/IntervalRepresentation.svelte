<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		accidentalSuffix,
		createSpelledNote,
		formatNoteName,
		normalizeRepresentation,
		resolveKeyboardNoteNames,
		spelledNoteFromId,
		type NoteNaming,
		type Representation,
		type SpelledNote
	} from '#lib/domain/index.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes,
		selectedIds = [],
		interactive = false,
		showNoteNames = true,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		allowKeyboardNoteNamesToggle = true,
		onNoteSelect,
		class: className = ''
	}: {
		representation: Representation;
		notes: SpelledNote[];
		selectedIds?: string[];
		interactive?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		onNoteSelect?: (note: SpelledNote) => void;
		class?: string;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);
	let localKeyboardNoteNames = $state<boolean | null>(null);
	const canonical = $derived(normalizeRepresentation(representation));

	const keyboardNoteNamesVisible = $derived(
		resolveKeyboardNoteNames({
			localToggle: allowKeyboardNoteNamesToggle ? localKeyboardNoteNames : null,
			activityOverride: keyboardNoteNamesOverride,
			globalDefault: globalKeyboardNoteNames
		})
	);

	const selectedMidis = $derived(
		selectedIds
			.map((id) => spelledNoteFromId(id)?.midi)
			.filter((midi): midi is number => midi !== undefined)
	);

	const selectedMidiSet = $derived(new Set(selectedMidis));

	const whiteLetters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
	const FRET_STRINGS = [
		{ label: 'E3', baseMidi: 52 },
		{ label: 'A3', baseMidi: 57 },
		{ label: 'D4', baseMidi: 62 },
		{ label: 'G4', baseMidi: 67 },
		{ label: 'B4', baseMidi: 71 },
		{ label: 'E5', baseMidi: 76 }
	] as const;
	const FRET_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
	const fretboardStrings = $derived(
		FRET_STRINGS.map((string) => ({
			label: string.label,
			frets: FRET_NUMBERS.map((fret) => ({
				fret,
				note: notes.find((candidate) => candidate.midi === string.baseMidi + fret)
			}))
		}))
	);
	const blackKeys: {
		afterLetter: (typeof whiteLetters)[number];
		letter: (typeof whiteLetters)[number];
		accidental: number;
	}[] = [
		{ afterLetter: 'C', letter: 'C', accidental: 1 },
		{ afterLetter: 'D', letter: 'D', accidental: 1 },
		{ afterLetter: 'F', letter: 'F', accidental: 1 },
		{ afterLetter: 'G', letter: 'G', accidental: 1 },
		{ afterLetter: 'A', letter: 'A', accidental: 1 }
	];

	type KeyboardKey = {
		id: string;
		name: string;
		midi: number;
		isBlack: boolean;
		leftPercent?: number;
	};

	const keyboardOctaves = $derived.by(() => {
		if (notes.length === 0) return { min: 4, max: 4 };
		const octaves = notes.map((note) => note.octave);
		return { min: Math.min(...octaves), max: Math.max(...octaves) };
	});

	const whiteKeys = $derived.by((): KeyboardKey[] => {
		const keys: KeyboardKey[] = [];
		for (let octave = keyboardOctaves.min; octave <= keyboardOctaves.max; octave += 1) {
			for (const letter of whiteLetters) {
				const note = createSpelledNote(letter, 0, octave);
				keys.push({ id: note.id, name: note.name, midi: note.midi, isBlack: false });
			}
		}
		return keys;
	});

	const blackKeyButtons = $derived.by((): KeyboardKey[] => {
		const total = whiteKeys.length;
		if (total === 0) return [];
		const keys: KeyboardKey[] = [];
		for (let octave = keyboardOctaves.min; octave <= keyboardOctaves.max; octave += 1) {
			const octaveOffset = (octave - keyboardOctaves.min) * 7;
			for (const black of blackKeys) {
				const afterIndex = whiteLetters.indexOf(black.afterLetter);
				const whiteIndex = octaveOffset + afterIndex;
				const note = createSpelledNote(black.letter, black.accidental, octave);
				keys.push({
					id: note.id,
					name: note.name,
					midi: note.midi,
					isBlack: true,
					leftPercent: ((whiteIndex + 1) / total) * 100
				});
			}
		}
		return keys;
	});

	const circleEntries = $derived.by(() => {
		const canonical = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
		return canonical.map((name, pitchClass) => {
			const poolNote = notes.find((note) => note.pitchClass === pitchClass);
			const displayNote =
				notes.find((note) => note.pitchClass === pitchClass && selectedMidiSet.has(note.midi)) ??
				poolNote ??
				createSpelledNote(name.slice(0, 1) as 'C', name.length > 1 ? 1 : 0, 4);
			return {
				pitchClass,
				label: displayNote.name,
				note: poolNote,
				selected: selectedMidiSet.has(displayNote.midi)
			};
		});
	});

	const selectedPitchClasses = $derived(
		new Set(selectedMidis.map((midi) => ((midi % 12) + 12) % 12))
	);

	function blackKeyAvailable(key: KeyboardKey): boolean {
		return (
			notes.some((candidate) => candidate.id === key.id) ||
			notes.some((candidate) => candidate.midi === key.midi)
		);
	}

	function keyLabel(key: KeyboardKey): string {
		const name = notes.find((note) => note.midi === key.midi)?.name ?? key.name;
		return formatNoteName(name, noteNaming);
	}

	function isKeySelected(key: KeyboardKey): boolean {
		return selectedMidiSet.has(key.midi);
	}

	function selectedOrder(key: KeyboardKey): number | undefined {
		const index = selectedMidis.indexOf(key.midi);
		return index === -1 ? undefined : index + 1;
	}

	function selectKey(key: KeyboardKey) {
		if (!interactive) return;
		const note =
			notes.find((candidate) => candidate.id === key.id) ??
			notes.find((candidate) => candidate.midi === key.midi);
		if (note) onNoteSelect?.(note);
	}

	function selectNote(note: SpelledNote) {
		if (!interactive) return;
		onNoteSelect?.(note);
	}

	function displayLabel(note: SpelledNote): string {
		if (canonical === 'degrees') {
			return `${note.degree}${accidentalSuffix(note.accidental).replaceAll('b', '♭').replaceAll('#', '♯')}`;
		}
		return `${note.solfege}${accidentalSuffix(note.accidental).replaceAll('b', '♭').replaceAll('#', '♯')}`;
	}

	$effect(() => {
		if (canonical !== 'staff' || !staffContainer) return;
		const handle = renderStaff(staffContainer, {
			notes: notes.map((note) => ({
				id: note.id,
				name: note.name,
				accidental: note.accidental,
				octave: note.octave
			})),
			selectedIds: [...selectedIds],
			interactive,
			onNoteClick: (noteId) => {
				const note = notes.find((candidate) => candidate.id === noteId);
				if (note) onNoteSelect?.(note);
			}
		});
		return () => handle.destroy();
	});
</script>

<div class={['flex flex-col gap-3', className]}>
	{#if canonical === 'staff'}
		<div
			class="overflow-x-auto rounded-lg border bg-white p-2"
			data-testid="interval-representation-staff"
		>
			<div bind:this={staffContainer}></div>
		</div>
	{:else if canonical === 'keyboard'}
		<div class="flex flex-col gap-2">
			{#if allowKeyboardNoteNamesToggle}
				<div class="flex justify-end">
					<Button
						variant="ghost"
						size="sm"
						class="h-7 px-2 text-xs"
						aria-pressed={keyboardNoteNamesVisible}
						onclick={() => (localKeyboardNoteNames = !keyboardNoteNamesVisible)}
						data-testid="keyboard-note-names-toggle"
					>
						{m.keyboard_note_names_toggle()}
					</Button>
				</div>
			{/if}
			<div
				class="relative flex h-48 w-full max-w-3xl overflow-hidden rounded-lg border bg-card select-none"
				data-testid="interval-representation-keyboard"
			>
				{#each whiteKeys as key (key.id)}
					<button
						type="button"
						class={[
							'relative flex flex-1 flex-col items-end justify-end border-r p-2 text-xs font-medium transition-colors last:border-r-0',
							isKeySelected(key)
								? 'bg-sky-100 text-sky-950 ring-2 ring-primary ring-inset dark:bg-sky-900/60 dark:text-sky-50'
								: 'bg-background text-muted-foreground hover:bg-accent',
							'cursor-default'
						]}
						aria-pressed={isKeySelected(key)}
						aria-label={keyLabel(key)}
						data-testid={`interval-key-${key.id}`}
						disabled={!interactive}
						onclick={() => selectKey(key)}
					>
						{#if selectedOrder(key)}
							<span
								class="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-current px-1.5 text-[0.65rem] font-semibold"
							>
								{selectedOrder(key)}
							</span>
						{/if}
						{#if keyboardNoteNamesVisible}
							<span>{keyLabel(key)}</span>
						{/if}
					</button>
				{/each}
				{#each blackKeyButtons as key (key.id)}
					<button
						type="button"
						class={[
							'absolute top-0 z-20 h-28 w-[6%] -translate-x-1/2 rounded-b-md border border-zinc-800 transition-colors focus-visible:ring-2 focus-visible:ring-ring',
							isKeySelected(key)
								? 'bg-primary text-primary-foreground'
								: blackKeyAvailable(key)
									? 'bg-zinc-900 text-zinc-200 hover:bg-zinc-700'
									: 'key-disabled-hatched cursor-not-allowed bg-zinc-900 text-zinc-200 opacity-60',
							'cursor-default'
						]}
						style={`left: ${key.leftPercent}%`}
						aria-pressed={isKeySelected(key)}
						aria-label={keyLabel(key)}
						data-testid={`interval-key-${key.id}`}
						disabled={!interactive || !blackKeyAvailable(key)}
						onclick={() => selectKey(key)}
					>
						{#if selectedOrder(key)}
							<span class="mt-1 block text-[0.65rem] font-semibold">{selectedOrder(key)}</span>
						{/if}
						{#if keyboardNoteNamesVisible}
							<span class="block text-[0.65rem]">{keyLabel(key)}</span>
						{/if}
					</button>
				{/each}
			</div>
		</div>
	{:else if canonical === 'grid'}
		<div
			class="flex flex-col gap-1 rounded-lg border bg-card p-3"
			data-testid="interval-representation-grid"
		>
			{#each [...notes].sort((a, b) => b.midi - a.midi) as note, index (`${note.id}-${index}`)}
				<button
					type="button"
					class={[
						'flex h-8 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors',
						selectedMidiSet.has(note.midi)
							? 'bg-primary text-primary-foreground'
							: 'bg-secondary/50 text-foreground hover:bg-accent',
						'cursor-default'
					]}
					aria-pressed={selectedMidiSet.has(note.midi)}
					data-testid={`interval-grid-${note.id}`}
					disabled={!interactive}
					onclick={() => selectNote(note)}
				>
					<span class="w-12 font-medium">
						{showNoteNames || selectedMidiSet.has(note.midi)
							? formatNoteName(note.id, noteNaming)
							: ''}
					</span>
					<span
						class={[
							'h-5 flex-1 rounded-sm border',
							selectedMidiSet.has(note.midi)
								? 'border-primary-foreground/60 bg-primary-foreground/20'
								: 'border-border bg-card'
						]}
					></span>
				</button>
			{/each}
		</div>
	{:else if canonical === 'fretboard'}
		<div
			class="overflow-x-auto rounded-lg border bg-card p-3"
			data-testid="interval-representation-fretboard"
		>
			<div class="flex flex-col gap-2">
				{#each fretboardStrings as string (string.label)}
					<div class="flex items-center gap-1">
						<span class="w-7 text-[0.68rem] font-medium text-muted-foreground">{string.label}</span>
						{#each string.frets as cell (cell.fret)}
							{#if cell.note}
								<button
									type="button"
									class={[
										'flex h-8 min-w-9 items-center justify-center rounded-full border px-1 text-[0.65rem] font-medium transition-colors',
										selectedMidiSet.has(cell.note.midi)
											? 'border-primary bg-primary text-primary-foreground'
											: 'bg-secondary/50 text-foreground hover:bg-accent',
										'cursor-default'
									]}
									aria-pressed={selectedMidiSet.has(cell.note.midi)}
									data-testid={`interval-fretboard-${cell.note.id}-${cell.fret}`}
									disabled={!interactive}
									onclick={() => {
										const note = cell.note;
										if (note) selectNote(note);
									}}
								>
									{showNoteNames || selectedMidiSet.has(cell.note.midi)
										? formatNoteName(cell.note.name, noteNaming)
										: ''}
								</button>
							{:else}
								<span class="h-8 min-w-9 rounded-full border border-border/40 bg-secondary/20"
								></span>
							{/if}
						{/each}
					</div>
				{/each}
			</div>
		</div>
	{:else if canonical === 'degrees' || canonical === 'solfege'}
		<div class="flex flex-wrap gap-2" data-testid={`interval-representation-${canonical}`}>
			{#each notes as note, index (`${note.id}-${index}`)}
				<button
					type="button"
					class={[
						'flex min-w-16 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						selectedMidiSet.has(note.midi)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						'cursor-default'
					]}
					aria-pressed={selectedMidiSet.has(note.midi)}
					data-testid={`interval-${canonical}-${note.id}`}
					disabled={!interactive}
					onclick={() => selectNote(note)}
				>
					<span class="text-base font-semibold">{displayLabel(note)}</span>
					{#if showNoteNames || selectedMidiSet.has(note.midi)}
						<span class="text-[0.68rem] opacity-80">
							{formatNoteName(note.id, noteNaming)}
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else if canonical === 'chromatic-circle'}
		<div
			class="relative mx-auto aspect-square w-full max-w-sm rounded-xl border bg-card p-4"
			data-testid="interval-representation-chromatic-circle"
		>
			<div class="absolute inset-6 rounded-full border border-dashed" aria-hidden="true"></div>
			{#each circleEntries as entry (entry.pitchClass)}
				<button
					type="button"
					class={[
						'absolute flex h-11 w-11 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
						selectedPitchClasses.has(entry.pitchClass)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-background text-foreground hover:bg-accent',
						'cursor-default'
					]}
					style={`left: ${50 + 38 * Math.cos(((-90 + entry.pitchClass * 30) * Math.PI) / 180)}%; top: ${50 + 38 * Math.sin(((-90 + entry.pitchClass * 30) * Math.PI) / 180)}%; transform: translate(-50%, -50%);`}
					aria-pressed={selectedPitchClasses.has(entry.pitchClass)}
					aria-label={formatNoteName(entry.label, noteNaming)}
					data-testid={`interval-circle-${entry.pitchClass}`}
					disabled={!interactive}
					onclick={() => entry.note && selectNote(entry.note)}
				>
					{formatNoteName(entry.label, noteNaming)}
				</button>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`interval-representation-${canonical}`}>
			{#each notes as note, index (`${note.id}-${index}`)}
				<button
					type="button"
					class={[
						'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						selectedMidiSet.has(note.midi)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent'
					]}
					data-testid={`interval-note-${note.id}`}
					disabled={!interactive}
					onclick={() => selectNote(note)}
				>
					{formatNoteName(note.id, noteNaming)}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.key-disabled-hatched {
		background-image: repeating-linear-gradient(
			135deg,
			color-mix(in oklab, var(--color-muted-foreground) 55%, transparent) 0 2px,
			transparent 2px 7px
		);
	}
</style>
