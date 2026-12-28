<script lang="ts">
	import NoteName from '#lib/components/NoteName.svelte';
	import PianoKeyboard from '#lib/components/representations/PianoKeyboard.svelte';
	import PianoRoll from '#lib/components/representations/PianoRoll.svelte';
	import StaffNotation from '#lib/components/representations/StaffNotation.svelte';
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

	let {
		representation,
		notes,
		selectedIds = [],
		disabled = false,
		selectable = false,
		editable = false,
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
		disabled?: boolean;
		selectable?: boolean;
		editable?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		onNoteSelect?: (note: SpelledNote) => void;
		class?: string;
	} = $props();

	let localKeyboardNoteNames = $state<boolean | null>(null);
	const canonical = $derived(normalizeRepresentation(representation));
	const canSelect = $derived(selectable && !disabled && onNoteSelect !== undefined);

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

	const circleEntries = $derived.by(() => {
		const canonicalPitches = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
		return canonicalPitches.map((name, pitchClass) => {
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

	function selectNote(note: SpelledNote) {
		if (!canSelect) return;
		onNoteSelect?.(note);
	}

	function selectKey(noteId: string) {
		const note =
			notes.find((candidate) => candidate.id === noteId) ??
			notes.find((candidate) => candidate.midi === spelledNoteFromId(noteId)?.midi);
		if (note) selectNote(note);
	}

	function displayLabel(note: SpelledNote): string {
		if (canonical === 'degrees') {
			return `${note.degree}${accidentalSuffix(note.accidental).replaceAll('b', '♭').replaceAll('#', '♯')}`;
		}
		return `${note.solfege}${accidentalSuffix(note.accidental).replaceAll('b', '♭').replaceAll('#', '♯')}`;
	}

	const staffNotes = $derived(
		notes.map((note) => ({
			id: note.id,
			name: note.letter,
			accidental: note.accidental,
			octave: note.octave
		}))
	);
	const orderedNotes = $derived([...notes].sort((left, right) => right.midi - left.midi));
</script>

<div
	class={['flex flex-col gap-3', className]}
	data-selectable={selectable ? 'true' : 'false'}
	data-editable={editable ? 'true' : 'false'}
	data-disabled={disabled ? 'true' : 'false'}
>
	{#if canonical === 'staff'}
		<StaffNotation
			notes={staffNotes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			containerTestId="interval-representation-staff"
			onNoteSelect={selectKey}
		/>
	{:else if canonical === 'keyboard'}
		<PianoKeyboard
			{notes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			showNoteNames={keyboardNoteNamesVisible}
			{noteNaming}
			showSelectionOrder
			{allowKeyboardNoteNamesToggle}
			onKeyboardNoteNamesToggle={() => (localKeyboardNoteNames = !keyboardNoteNamesVisible)}
			testIdPrefix="interval-key"
			containerTestId="interval-representation-keyboard"
			onNoteSelect={(note) => selectNote(note as SpelledNote)}
		/>
	{:else if canonical === 'piano-roll'}
		<PianoRoll
			{notes}
			{selectedIds}
			{disabled}
			{selectable}
			{editable}
			{showNoteNames}
			{noteNaming}
			testIdPrefix="interval-piano-roll"
			containerTestId="interval-representation-piano-roll"
			onNoteSelect={(note) => selectNote(note as SpelledNote)}
		/>
	{:else if canonical === 'fretboard'}
		<div
			class={['overflow-x-auto rounded-lg border bg-card p-3', disabled ? 'opacity-60' : '']}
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
									disabled={disabled || !selectable}
									onclick={() => {
										const note = cell.note;
										if (note) selectNote(note);
									}}
								>
									{#if showNoteNames || selectedMidiSet.has(cell.note.midi)}<NoteName
											note={cell.note.name}
											naming={noteNaming}
										/>{/if}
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
					disabled={disabled || !selectable}
					onclick={() => selectNote(note)}
				>
					<span class="text-base font-semibold">{displayLabel(note)}</span>
					{#if showNoteNames || selectedMidiSet.has(note.midi)}
						<span class="text-[0.68rem] opacity-80">
							<NoteName note={note.id} naming={noteNaming} />
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else if canonical === 'chromatic-circle'}
		<div
			class={[
				'relative mx-auto aspect-square w-full max-w-sm rounded-xl border bg-card p-4',
				disabled ? 'opacity-60' : ''
			]}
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
					disabled={disabled || !selectable}
					onclick={() => entry.note && selectNote(entry.note)}
				>
					<NoteName note={entry.label} naming={noteNaming} />
				</button>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`interval-representation-${canonical}`}>
			{#each orderedNotes as note, index (`${note.id}-${index}`)}
				<button
					type="button"
					class={[
						'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						selectedMidiSet.has(note.midi)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						disabled ? 'cursor-not-allowed opacity-60' : ''
					]}
					data-testid={`interval-note-${note.id}`}
					disabled={disabled || !selectable}
					onclick={() => selectNote(note)}
				>
					<NoteName note={note.id} naming={noteNaming} />
				</button>
			{/each}
		</div>
	{/if}
</div>
