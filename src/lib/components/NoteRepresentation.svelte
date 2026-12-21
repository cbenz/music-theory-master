<script lang="ts">
	import { playNoteInfo } from '#lib/audio/note-player.ts';
	import { notesInOctave, type NoteInfo, type Representation } from '#lib/domain/index.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes,
		highlightId = null,
		interactive = false,
		showNoteNames = false,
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
		playNote?: NoteInfo | null;
		playLabel?: string | null;
		showPlayButton?: boolean;
		playable?: boolean;
		onNoteSelect?: (note: NoteInfo) => void;
		class?: string;
	} = $props();

	let staffContainer = $state<HTMLDivElement | null>(null);

	const octave = $derived(notes[0]?.octave ?? 4);
	const octaveNotes = $derived(notesInOctave(octave));
	const availableIds = $derived(new Set(notes.map((note) => note.id)));
	const playTarget = $derived(
		playNote ??
			(highlightId ? (notes.find((note) => note.id === highlightId) ?? notes[0]) : notes[0]) ??
			null
	);

	const blackKeys = [
		{ left: 14.285, label: 'C♯' },
		{ left: 28.571, label: 'D♯' },
		{ left: 57.142, label: 'F♯' },
		{ left: 71.428, label: 'G♯' },
		{ left: 85.714, label: 'A♯' }
	];

	$effect(() => {
		if (representation !== 'staff' || !staffContainer) return;
		const handle = renderStaff(staffContainer, {
			notes,
			selectedId: highlightId,
			interactive,
			onNoteClick: (noteId) => {
				const note = notes.find((candidate) => candidate.id === noteId);
				if (!note) return;
				if (playable) playNoteInfo(note);
				if (interactive) onNoteSelect?.(note);
			}
		});
		return () => handle.destroy();
	});

	function select(note: NoteInfo) {
		if (playable) playNoteInfo(note);
		if (interactive && availableIds.has(note.id)) {
			onNoteSelect?.(note);
		}
	}

	function playTargetNote() {
		if (playTarget && playable) playNoteInfo(playTarget);
	}
</script>

<div class={['flex flex-col gap-3', className]}>
	{#if representation === 'staff'}
		<div
			class="overflow-x-auto rounded-lg border bg-white p-2"
			data-testid="note-representation-staff"
		>
			<div bind:this={staffContainer}></div>
		</div>
	{:else if representation === 'keyboard'}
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
							? 'bg-primary text-primary-foreground'
							: 'bg-background text-muted-foreground hover:bg-accent',
						interactive && availableIds.has(note.id) ? 'cursor-pointer' : '',
						!interactive && !availableIds.has(note.id) ? 'opacity-60' : ''
					]}
					aria-pressed={highlightId === note.id}
					aria-label={showNoteNames ? note.id : m.representation_keyboard_key({ index: index + 1 })}
					data-testid={`note-representation-key-${note.id}`}
					onclick={() => select(note)}
				>
					{#if showNoteNames}
						<span>{note.name}</span>
					{/if}
				</button>
			{/each}
			{#each blackKeys as key (key.label)}
				<span
					class="pointer-events-none absolute top-0 h-24 w-[8%] -translate-x-1/2 rounded-b-md border border-zinc-800 bg-zinc-900"
					style={`left: ${key.left}%`}
					aria-hidden="true"
				></span>
			{/each}
		</div>
	{:else if representation === 'degrees' || representation === 'solfege'}
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${representation}`}>
			{#each octaveNotes as note (note.id)}
				<button
					type="button"
					class={[
						'flex min-w-14 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
						highlightId === note.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-foreground hover:bg-accent',
						interactive && availableIds.has(note.id) ? 'cursor-pointer' : '',
						!interactive && !availableIds.has(note.id) ? 'opacity-60' : ''
					]}
					aria-pressed={highlightId === note.id}
					data-testid={`note-representation-degree-${note.id}`}
					onclick={() => select(note)}
				>
					<span class="text-base font-semibold">
						{representation === 'degrees' ? note.degree : note.solfege}
					</span>
					{#if showNoteNames}
						<span class="text-[0.68rem] opacity-80">{note.name}</span>
					{/if}
				</button>
			{/each}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`note-representation-${representation}`}>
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
					{note.id}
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
