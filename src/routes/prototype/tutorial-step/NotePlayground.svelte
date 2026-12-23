<script lang="ts">
	import {
		LESSON_REPRESENTATIONS,
		NOTES,
		isNoteId,
		noteLabel,
		type NoteId,
		type TutorialPrototypeState
	} from './prototype-state.svelte';

	let {
		model,
		large = false
	}: {
		model: TutorialPrototypeState;
		large?: boolean;
	} = $props();

	const whiteKeys = NOTES;
	// Black keys are decorative on the one-octave keyboard; they sit after these white-key indexes.
	const blackKeys = [
		{ id: 'C#4', afterWhite: 0 },
		{ id: 'D#4', afterWhite: 1 },
		{ id: 'F#4', afterWhite: 3 },
		{ id: 'G#4', afterWhite: 4 },
		{ id: 'A#4', afterWhite: 5 }
	];
	const whiteKeyCount = NOTES.length;
	const whiteWidth = 100 / whiteKeyCount;
	// Geometry adapted from melody-master-3000's piano-keyboard (black/white ratio 0.53, slight bias).
	const blackWidth = whiteWidth * 0.53;

	function blackKeyLeft(afterWhite: number): number {
		const boundary = (afterWhite + 1) * whiteWidth;
		const bias =
			afterWhite === 0 || afterWhite === 3
				? -whiteWidth / 12
				: afterWhite === 1 || afterWhite === 5
					? whiteWidth / 12
					: 0;
		return boundary - blackWidth / 2 + bias;
	}

	let dragging = $state(false);
	let activePointerId: number | null = null;

	function noteAtPoint(clientX: number, clientY: number): NoteId | null {
		const element = document.elementFromPoint(clientX, clientY);
		const target = element?.closest<HTMLElement>('[data-note]');
		const id = target?.dataset.note;
		return id && isNoteId(id) ? id : null;
	}

	function handlePointerDown(event: PointerEvent, note: NoteId) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		dragging = true;
		activePointerId = event.pointerId;
		model.selectNote(note);
	}

	function handlePointerMove(event: PointerEvent) {
		if (!dragging || event.pointerId !== activePointerId) return;
		const note = noteAtPoint(event.clientX, event.clientY);
		if (note && note !== model.selectedNote) model.selectNote(note);
	}

	function handlePointerUp(event: PointerEvent) {
		if (event.pointerId !== activePointerId) return;
		dragging = false;
		activePointerId = null;
	}

	function handleClick(event: MouseEvent, note: NoteId) {
		// Pointer interactions already trigger on pointerdown; only keyboard/synthetic clicks remain.
		if (event.detail === 0) model.selectNote(note);
	}
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<div class="select-none" data-testid="note-playground">
	{#each LESSON_REPRESENTATIONS as representation (representation)}
		{#if representation === 'keyboard'}
			<div class="mb-4" data-representation="keyboard">
				<div class="relative w-full touch-none">
					<div
						class="grid w-full grid-cols-8 overflow-hidden rounded-b-lg border border-border bg-card shadow-sm"
						style:height={large ? '9rem' : '7.5rem'}
						role="group"
						aria-label="Clavier d'une octave"
					>
						{#each whiteKeys as key (key.id)}
							<button
								type="button"
								data-note={key.id}
								data-testid={`piano-key-${key.id}`}
								aria-label={noteLabel(key)}
								aria-pressed={model.selectedNote === key.id}
								onpointerdown={(event) => handlePointerDown(event, key.id)}
								onclick={(event) => handleClick(event, key.id)}
								class={[
									'relative flex h-full min-w-0 touch-none appearance-none flex-col items-center justify-end overflow-hidden border-r border-border transition-colors outline-none select-none first:rounded-bl-lg last:rounded-br-lg last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
									model.selectedNote === key.id
										? 'bg-gradient-to-b from-accent to-accent/70 text-foreground ring-2 ring-primary ring-inset'
										: 'bg-gradient-to-b from-card to-muted/40 text-foreground hover:from-card hover:to-accent/60'
								]}
							>
								<span
									class={[
										'pointer-events-none flex flex-col items-center gap-0.5 pb-2',
										large ? 'text-base' : 'text-[11px] sm:text-xs'
									]}
								>
									<span class="leading-none font-semibold">{key.name}</span>
								</span>
							</button>
						{/each}
					</div>
					{#each blackKeys as blackKey (blackKey.id)}
						<div
							aria-hidden="true"
							class="piano-black-key pointer-events-none absolute top-0 z-30 rounded-b-md border"
							style:left={`${blackKeyLeft(blackKey.afterWhite)}%`}
							style:width={`${blackWidth}%`}
							style:height={large ? '62%' : '60%'}
						></div>
					{/each}
				</div>
				<p class="mt-2 text-[11px] text-muted-foreground">
					Cliquez, glissez sur les touches ou utilisez ↑ / ↓.
				</p>
			</div>
		{/if}

		{#if representation === 'grid'}
			<div data-representation="grid" class="touch-none">
				<div class="grid grid-cols-4 gap-1.5 sm:grid-cols-8" role="group" aria-label="Notes">
					{#each NOTES as cell (cell.id)}
						<button
							type="button"
							data-note={cell.id}
							data-testid={`note-cell-${cell.id}`}
							aria-label={noteLabel(cell)}
							aria-pressed={model.selectedNote === cell.id}
							onpointerdown={(event) => handlePointerDown(event, cell.id)}
							onclick={(event) => handleClick(event, cell.id)}
							class={[
								'flex touch-none appearance-none flex-col items-center justify-center gap-0.5 rounded-lg border px-1 transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
								'min-h-12 py-2',
								model.selectedNote === cell.id
									? 'border-primary bg-gradient-to-b from-accent to-accent/70 text-foreground'
									: 'border-border bg-gradient-to-b from-card to-muted/60 text-foreground hover:border-ring/60 hover:from-card hover:to-accent/60'
							]}
						>
							<span class={['leading-none font-semibold', large ? 'text-base' : 'text-sm']}>
								{cell.name}
							</span>
						</button>
					{/each}
				</div>
			</div>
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
