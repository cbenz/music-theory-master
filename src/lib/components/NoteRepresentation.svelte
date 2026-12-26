<script lang="ts">
	import { getAudioPort } from '#lib/audio/ports.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		createSpelledNote,
		formatNoteName,
		normalizeRepresentation,
		notesInOctave,
		resolveKeyboardNoteNames,
		type NoteInfo,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes,
		highlightId = null,
		interactive = false,
		showNoteNames = false,
		noteNaming = 'letters',
		globalKeyboardNoteNames = true,
		keyboardNoteNamesOverride = null,
		allowKeyboardNoteNamesToggle = true,
		playNote = null,
		playLabel = null,
		showPlayButton = true,
		playable = true,
		onNoteSelect,
		class: className = ''
	}: {
		representation: Representation;
		notes: NoteInfo[];
		highlightId?: string | null;
		interactive?: boolean;
		showNoteNames?: boolean;
		noteNaming?: NoteNaming;
		globalKeyboardNoteNames?: boolean;
		keyboardNoteNamesOverride?: boolean | null;
		allowKeyboardNoteNamesToggle?: boolean;
		playNote?: NoteInfo | null;
		playLabel?: string | null;
		showPlayButton?: boolean;
		playable?: boolean;
		onNoteSelect?: (note: NoteInfo) => void;
		class?: string;
	} = $props();

	const audio = getAudioPort();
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

	const octave = $derived(notes[0]?.octave ?? 4);
	const octaveNotes = $derived(notesInOctave(octave));
	const availableIds = $derived(new Set(notes.map((note) => note.id)));
	const playTarget = $derived(
		playNote ??
			(highlightId ? (notes.find((note) => note.id === highlightId) ?? notes[0]) : notes[0]) ??
			null
	);

	const blackKeyDefinitions = [
		{ letter: 'C', left: 14.285 },
		{ letter: 'D', left: 28.571 },
		{ letter: 'F', left: 57.142 },
		{ letter: 'G', left: 71.428 },
		{ letter: 'A', left: 85.714 }
	] as const;
	const blackKeys = $derived(
		blackKeyDefinitions.map((definition) => {
			const spelled = createSpelledNote(definition.letter, 1, octave);
			const note = notes.find((candidate) => candidate.id === spelled.id) ?? {
				id: spelled.id,
				name: spelled.letter,
				octave: spelled.octave,
				pitchClass: spelled.pitchClass,
				midi: spelled.midi,
				frequencyHz: spelled.frequencyHz,
				degree: spelled.degree,
				solfege: spelled.solfege
			};
			const available =
				availableIds.has(spelled.id) || notes.some((candidate) => candidate.midi === spelled.midi);
			return { ...definition, id: spelled.id, note, available };
		})
	);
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
				note: octaveNotes.find((candidate) => candidate.midi === string.baseMidi + fret)
			}))
		}))
	);

	$effect(() => {
		if (canonical !== 'staff' || !staffContainer) return;
		const handle = renderStaff(staffContainer, {
			notes,
			selectedId: highlightId,
			interactive,
			onNoteClick: (noteId) => {
				const note = notes.find((candidate) => candidate.id === noteId);
				if (!note) return;
				if (playable) audio.playNote(note);
				if (interactive) onNoteSelect?.(note);
			}
		});
		return () => handle.destroy();
	});

	function keyLabelFor(note: NoteInfo): string {
		return keyboardNoteNamesVisible
			? formatNoteName(note.id, noteNaming)
			: m.representation_keyboard_key({ index: 1 });
	}

	function select(note: NoteInfo) {
		if (playable) audio.playNote(note);
		if (interactive && availableIds.has(note.id)) {
			onNoteSelect?.(note);
		}
	}

	function playTargetNote() {
		if (playTarget && playable) audio.playNote(playTarget);
	}
</script>

<div class={['flex flex-col gap-3', className]}>
	{#if canonical === 'staff'}
		<div
			class="overflow-x-auto rounded-lg border bg-white p-2"
			data-testid="note-representation-staff"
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
				class="relative flex h-44 w-full max-w-xl overflow-hidden rounded-lg border bg-card select-none"
				data-testid="note-representation-keyboard"
			>
				{#each octaveNotes as note, index (note.id)}
					<button
						type="button"
						class={[
							'relative flex flex-1 flex-col items-end justify-end border-r p-2 text-xs font-medium transition-colors last:border-r-0',
							highlightId === note.id
								? 'bg-sky-100 text-sky-950 ring-2 ring-primary ring-inset dark:bg-sky-900/60 dark:text-sky-50'
								: 'bg-background text-muted-foreground hover:bg-accent',
							!interactive && !availableIds.has(note.id) ? 'opacity-60' : ''
						]}
						aria-pressed={highlightId === note.id}
						aria-label={keyboardNoteNamesVisible
							? formatNoteName(note.id, noteNaming)
							: m.representation_keyboard_key({ index: index + 1 })}
						data-testid={`note-representation-key-${note.id}`}
						onclick={() => select(note)}
					>
						{#if keyboardNoteNamesVisible}
							<span>{formatNoteName(note.name, noteNaming)}</span>
						{/if}
					</button>
				{/each}
				{#each blackKeys as key (key.id)}
					<button
						type="button"
						class={[
							'absolute top-0 z-20 h-24 w-[8%] -translate-x-1/2 rounded-b-md border border-zinc-800 text-[9px] text-zinc-100 transition-colors focus-visible:ring-2 focus-visible:ring-ring',
							highlightId === key.id
								? 'bg-primary text-primary-foreground'
								: key.available
									? 'bg-zinc-900 hover:bg-zinc-700'
									: 'cursor-not-allowed bg-zinc-900 opacity-60',
							!key.available ? 'key-disabled-hatched' : ''
						]}
						style={`left: ${key.left}%`}
						aria-pressed={highlightId === key.id}
						aria-label={keyLabelFor(key.note)}
						data-testid={`note-representation-key-${key.id}`}
						disabled={!interactive || !key.available}
						onclick={() => select(key.note)}
					>
						{#if keyboardNoteNamesVisible && key.available}
							<span>{formatNoteName(key.id, noteNaming)}</span>
						{/if}
					</button>
				{/each}
			</div>
		</div>
	{:else if canonical === 'grid'}
		<div
			class="flex flex-col gap-1 rounded-lg border bg-card p-3"
			data-testid="note-representation-grid"
		>
			{#each [...octaveNotes].reverse() as note (note.id)}
				<button
					type="button"
					class={[
						'flex h-7 w-full items-center gap-2 rounded px-2 text-left text-xs transition-colors',
						highlightId === note.id
							? 'bg-primary text-primary-foreground'
							: availableIds.has(note.id)
								? 'bg-secondary/50 text-foreground hover:bg-accent'
								: 'bg-secondary/20 text-muted-foreground opacity-60',
						''
					]}
					aria-pressed={highlightId === note.id}
					data-testid={`note-representation-grid-${note.id}`}
					onclick={() => select(note)}
				>
					<span class="w-8 font-medium">
						{showNoteNames || highlightId === note.id ? formatNoteName(note.id, noteNaming) : ''}
					</span>
					<span
						class={[
							'h-5 flex-1 rounded-sm border',
							highlightId === note.id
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
			data-testid="note-representation-fretboard"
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
										highlightId === cell.note.id
											? 'border-primary bg-primary text-primary-foreground'
											: availableIds.has(cell.note.id)
												? 'bg-secondary/50 text-foreground hover:bg-accent'
												: 'bg-secondary/20 text-muted-foreground opacity-60',
										''
									]}
									aria-pressed={highlightId === cell.note.id}
									data-testid={`note-representation-fretboard-${cell.note.id}-${cell.fret}`}
									onclick={() => {
										const note = cell.note;
										if (note) select(note);
									}}
								>
									{showNoteNames || highlightId === cell.note.id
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
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${canonical}`}>
			{#each octaveNotes as note (note.id)}
				<button
					type="button"
					class={[
						'flex min-w-14 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						highlightId === note.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						'',
						!interactive && !availableIds.has(note.id) ? 'opacity-60' : ''
					]}
					aria-pressed={highlightId === note.id}
					data-testid={`note-representation-degree-${note.id}`}
					onclick={() => select(note)}
				>
					<span class="text-base font-semibold">
						{canonical === 'degrees' ? note.degree : note.solfege}
					</span>
					{#if showNoteNames}
						<span class="text-[0.68rem] opacity-80">
							{formatNoteName(note.name, noteNaming)}
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${canonical}`}>
			{#each notes as note (note.id)}
				<button
					type="button"
					class={[
						'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						highlightId === note.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent'
					]}
					data-testid={`note-representation-note-${note.id}`}
					onclick={() => select(note)}
				>
					{formatNoteName(note.id, noteNaming)}
				</button>
			{/each}
		</div>
	{/if}

	{#if showPlayButton && playable && playTarget}
		<div>
			<button
				type="button"
				class="rounded-md border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
				data-testid="representation-play-note"
				onclick={playTargetNote}
			>
				▶ {playLabel ?? m.representation_play_note()}
			</button>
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
