<script lang="ts">
	import { playNoteInfo } from '#lib/audio/note-player.ts';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import {
		noteFromId,
		notesInOctave,
		normalizeRepresentationList,
		type NoteInfo,
		type NoteNaming,
		type Representation
	} from '#lib/domain/index.ts';
	import { noteDisplayName, representationLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		noteIds,
		octave = 4,
		representations,
		naming = 'letters',
		selectedId = null,
		onselect
	}: {
		noteIds?: string[];
		octave?: number;
		representations: Representation[];
		naming?: NoteNaming;
		selectedId?: string | null;
		onselect: (note: NoteInfo) => void;
	} = $props();

	const notes = $derived(
		noteIds && noteIds.length > 0
			? noteIds
					.map((noteId) => noteFromId(noteId))
					.filter((note): note is NoteInfo => note !== undefined)
			: notesInOctave(octave)
	);
	const noteById = $derived(new Map(notes.map((note) => [note.id, note])));
	const shownRepresentations = $derived(normalizeRepresentationList(representations));

	const blackKeyNames = ['C', 'D', 'F', 'G', 'A'] as const;

	function blackKeyLeft(index: number): string {
		const whiteWidth = 100 / notes.length;
		const blackWidth = whiteWidth * 0.53;
		const bias =
			notes[index]?.name === 'C' || notes[index]?.name === 'F'
				? -whiteWidth / 12
				: notes[index]?.name === 'D' || notes[index]?.name === 'A'
					? whiteWidth / 12
					: 0;
		return `${(index + 1) * whiteWidth - blackWidth / 2 + bias}%`;
	}

	let dragging = $state(false);
	let activePointers: Record<number, string> = {};

	function select(note: NoteInfo) {
		playNoteInfo(note);
		onselect(note);
	}

	function selectById(noteId: string) {
		const note = noteById.get(noteId);
		if (!note) return;
		if (note.id === selectedId) return;
		select(note);
	}

	function noteAtPoint(clientX: number, clientY: number): string | null {
		const element = document.elementFromPoint(clientX, clientY);
		const target = element?.closest<HTMLElement>('[data-note]');
		const id = target?.dataset.note;
		return id && noteById.has(id) ? id : null;
	}

	function handlePointerDown(event: PointerEvent, noteId: string) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		dragging = true;
		activePointers[event.pointerId] = noteId;
		selectById(noteId);
	}

	function handlePointerMove(event: PointerEvent) {
		if (!dragging || !(event.pointerId in activePointers)) return;
		const noteId = noteAtPoint(event.clientX, event.clientY);
		if (!noteId) return;
		const previous = activePointers[event.pointerId];
		if (previous === noteId) return;
		activePointers[event.pointerId] = noteId;
		selectById(noteId);
	}

	function handlePointerUp(event: PointerEvent) {
		delete activePointers[event.pointerId];
		if (Object.keys(activePointers).length === 0) dragging = false;
	}

	function handleClick(event: MouseEvent, noteId: string) {
		// Pointer interactions already select on pointerdown; only keyboard/synthetic clicks remain.
		if (event.detail === 0) selectById(noteId);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (
			event.key !== 'ArrowRight' &&
			event.key !== 'ArrowUp' &&
			event.key !== 'ArrowLeft' &&
			event.key !== 'ArrowDown'
		) {
			return;
		}
		const currentIndex = Math.max(
			0,
			notes.findIndex((note) => note.id === selectedId)
		);
		const delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1;
		const next = notes[Math.min(notes.length - 1, Math.max(0, currentIndex + delta))];
		if (!next) return;
		event.preventDefault();
		selectById(next.id);
	}
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<div
	class="flex flex-col gap-4 select-none"
	data-testid="note-playground"
	data-selected-id={selectedId ?? ''}
>
	{#each shownRepresentations as representation (representation)}
		{#if representation === 'keyboard'}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="keyboard"
				data-testid="tutorial-representation-keyboard"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<div class="relative w-full touch-none">
					<div
						class="grid w-full overflow-hidden rounded-b-lg border border-border bg-card shadow-sm"
						style:grid-template-columns={`repeat(${notes.length}, minmax(0, 1fr))`}
						style:height="8.5rem"
						role="group"
						aria-label={m.tutorial_playground_keyboard_label()}
					>
						{#each notes as key, index (key.id)}
							<button
								type="button"
								data-note={key.id}
								data-testid={`piano-key-${key.id}`}
								aria-label={noteDisplayName(key, naming)}
								aria-pressed={selectedId === key.id}
								onpointerdown={(event) => handlePointerDown(event, key.id)}
								onclick={(event) => handleClick(event, key.id)}
								onkeydown={handleKeydown}
								class={[
									'relative flex h-full min-w-0 touch-none appearance-none flex-col items-center justify-end overflow-hidden border-r border-border transition-colors outline-none select-none first:rounded-bl-lg last:rounded-br-lg last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
									selectedId === key.id
										? 'bg-gradient-to-b from-accent to-accent/70 text-foreground ring-2 ring-primary ring-inset'
										: 'bg-gradient-to-b from-card to-muted/40 text-foreground hover:from-card hover:to-accent/60'
								]}
							>
								<span
									class="pointer-events-none flex flex-col items-center gap-0.5 pb-2 text-[11px] sm:text-xs"
								>
									<span class="leading-none font-semibold">{noteDisplayName(key, naming)}</span>
								</span>
							</button>
							{#if blackKeyNames.includes(key.name as (typeof blackKeyNames)[number]) && index < notes.length - 1}
								<div
									aria-hidden="true"
									class="piano-black-key pointer-events-none absolute top-0 z-30 rounded-b-md border"
									style:left={blackKeyLeft(index)}
									style:width={`${(100 / notes.length) * 0.53}%`}
									style:height="60%"
								></div>
							{/if}
						{/each}
					</div>
				</div>
				<p class="mt-2 text-[11px] text-muted-foreground">{m.tutorial_playground_hint()}</p>
			</section>
		{:else if representation === 'grid'}
			<section
				class="flex touch-none flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation="grid"
				data-testid="tutorial-representation-grid"
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<div
					class="grid grid-cols-4 gap-1.5 sm:grid-cols-8"
					role="group"
					aria-label={m.tutorial_playground_grid_label()}
				>
					{#each notes as cell (cell.id)}
						<button
							type="button"
							data-note={cell.id}
							data-testid={`note-cell-${cell.id}`}
							aria-label={noteDisplayName(cell, naming)}
							aria-pressed={selectedId === cell.id}
							onpointerdown={(event) => handlePointerDown(event, cell.id)}
							onclick={(event) => handleClick(event, cell.id)}
							onkeydown={handleKeydown}
							class={[
								'flex min-h-12 touch-none appearance-none flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-2 transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
								selectedId === cell.id
									? 'border-primary bg-gradient-to-b from-accent to-accent/70 text-foreground'
									: 'border-border bg-gradient-to-b from-card to-muted/60 text-foreground hover:border-ring/60 hover:from-card hover:to-accent/60'
							]}
						>
							<span class="text-sm leading-none font-semibold">
								{noteDisplayName(cell, naming)}
							</span>
						</button>
					{/each}
				</div>
			</section>
		{:else}
			<section
				class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
				data-representation={representation}
				data-testid={`tutorial-representation-${representation}`}
			>
				<h3 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					{representationLabel(representation)}
				</h3>
				<NoteRepresentation
					{representation}
					{notes}
					highlightId={selectedId}
					interactive
					showNoteNames={representation !== 'staff'}
					noteNaming={naming}
					playable={false}
					showPlayButton={false}
					onNoteSelect={(note: NoteInfo) => select(note)}
				/>
			</section>
		{/if}
	{/each}
</div>

<style>
	.piano-black-key {
		border-color: var(--color-foreground);
		background-color: var(--color-foreground);
		background-image:
			repeating-linear-gradient(
				135deg,
				color-mix(in oklab, var(--color-background) 42%, transparent) 0 2px,
				transparent 2px 7px
			),
			linear-gradient(
				to bottom,
				color-mix(in oklab, var(--color-foreground) 82%, var(--color-muted-foreground)),
				var(--color-foreground)
			);
		box-shadow: 0 2px 4px color-mix(in oklab, var(--color-foreground) 35%, transparent);
	}
</style>
