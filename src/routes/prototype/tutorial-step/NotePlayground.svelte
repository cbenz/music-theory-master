<script lang="ts">
	import {
		LESSON_REPRESENTATIONS,
		NOTES,
		formatFrequency,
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

	const note = $derived(model.selectedNoteData);
</script>

<svelte:window
	onpointermove={handlePointerMove}
	onpointerup={handlePointerUp}
	onpointercancel={handlePointerUp}
/>

<div class="select-none" data-testid="note-playground">
	<div class="mb-3 flex flex-wrap items-end justify-between gap-2">
		<div>
			<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
				Note sélectionnée
			</p>
			<p
				class={['font-semibold tracking-tight', large ? 'text-2xl' : 'text-lg']}
				data-testid="selected-note-label"
			>
				{noteLabel(note)}
			</p>
		</div>
		<span
			class={[
				'rounded-full border bg-background/80 px-2.5 py-1 font-mono text-muted-foreground tabular-nums',
				large ? 'text-sm' : 'text-xs'
			]}
			data-testid="selected-note-frequency"
		>
			{formatFrequency(note.frequency)}
		</span>
	</div>

	{#each LESSON_REPRESENTATIONS as representation (representation)}
		{#if representation === 'keyboard'}
			<div class="mb-4" data-representation="keyboard">
				<div class={['relative touch-none', large && 'mb-1']}>
					<div
						class="flex"
						style:height={large ? '11rem' : '7rem'}
						role="group"
						aria-label="Clavier d'une octave"
					>
						{#each whiteKeys as key, index (key.id)}
							<button
								type="button"
								data-note={key.id}
								data-testid={`piano-key-${key.id}`}
								aria-label={noteLabel(key)}
								aria-pressed={model.selectedNote === key.id}
								onpointerdown={(event) => handlePointerDown(event, key.id)}
								onclick={(event) => handleClick(event, key.id)}
								class={[
									'relative flex touch-none flex-col items-center justify-end overflow-hidden border border-b-4 border-b-black/20 transition-colors select-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
									index === 0 ? 'rounded-bl-lg' : '',
									index === whiteKeyCount - 1 ? 'rounded-br-lg' : '',
									model.selectedNote === key.id
										? 'border-primary bg-primary text-primary-foreground'
										: 'border-border bg-card text-foreground hover:bg-accent'
								]}
							>
								<span
									class={[
										'pointer-events-none flex flex-col items-center gap-0.5 pb-2',
										large ? 'text-base' : 'text-xs'
									]}
								>
									<span class="font-semibold">{key.name}</span>
									<span class="font-mono text-[10px] opacity-70">{key.latin}{key.octave}</span>
								</span>
							</button>
						{/each}
					</div>
					{#each blackKeys as blackKey (blackKey.id)}
						<div
							aria-hidden="true"
							class="pointer-events-none absolute top-0 z-10 w-[6%] rounded-b-md bg-slate-900 shadow-md"
							style:left={`${((blackKey.afterWhite + 1) / whiteKeyCount) * 100 - 3}%`}
							style:height={large ? '64%' : '60%'}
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
				<div class="mb-1.5 flex items-center justify-between">
					<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
						Grille des notes
					</p>
					<span class="text-[10px] text-muted-foreground">synchronisée avec le clavier</span>
				</div>
				<div
					class="grid grid-cols-4 gap-1.5 sm:grid-cols-8"
					role="group"
					aria-label="Grille des notes"
				>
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
								'flex touch-none flex-col items-center justify-center gap-0.5 rounded-lg border px-1 transition-colors select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
								large ? 'min-h-16 py-2.5' : 'min-h-12 py-2',
								model.selectedNote === cell.id
									? 'border-primary bg-primary text-primary-foreground shadow-sm'
									: 'border-border bg-card text-foreground hover:bg-accent'
							]}
						>
							<span class={['leading-none font-semibold', large ? 'text-base' : 'text-sm']}>
								{cell.name}
							</span>
							<span class="font-mono text-[10px] opacity-70">{cell.latin}{cell.octave}</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}
	{/each}
</div>
