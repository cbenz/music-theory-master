<script lang="ts">
	import { getAudioPort } from '#lib/audio/ports.ts';
	import type { Chord, ChordNote, Representation } from '#lib/domain/index.ts';
	import { renderStaff } from '#lib/representation/staff-adapter.ts';
	import { chordNoteLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representation,
		notes = undefined,
		chord = null,
		showPlayButton = true,
		playable = true,
		playLabel = null,
		class: className = ''
	}: {
		representation: Representation;
		notes?: ChordNote[];
		chord?: Chord | null;
		showPlayButton?: boolean;
		playable?: boolean;
		playLabel?: string | null;
		class?: string;
	} = $props();

	const audio = getAudioPort();
	let staffContainer = $state<HTMLDivElement | null>(null);

	const displayedNotes = $derived(notes ?? chord?.inversionNotes ?? []);
	const activePitchClasses = $derived(new Set(displayedNotes.map((note) => note.pitchClass)));
	const activeIds = $derived(new Set(displayedNotes.map((note) => note.id)));

	const whiteKeys = [
		{ name: 'C', pitchClass: 0 },
		{ name: 'D', pitchClass: 2 },
		{ name: 'E', pitchClass: 4 },
		{ name: 'F', pitchClass: 5 },
		{ name: 'G', pitchClass: 7 },
		{ name: 'A', pitchClass: 9 },
		{ name: 'B', pitchClass: 11 }
	];
	const blackKeys = [
		{ name: 'C♯', pitchClass: 1, left: 14.285 },
		{ name: 'D♯', pitchClass: 3, left: 28.571 },
		{ name: 'F♯', pitchClass: 6, left: 57.142 },
		{ name: 'G♯', pitchClass: 8, left: 71.428 },
		{ name: 'A♯', pitchClass: 10, left: 85.714 }
	];

	$effect(() => {
		if (representation !== 'staff' || !staffContainer) return;
		const staffNotes = displayedNotes.map((note) => ({
			id: note.id,
			name: note.name,
			octave: note.octave,
			accidental: note.accidental
		}));
		const handle = renderStaff(staffContainer, {
			notes: staffNotes,
			chord: true,
			width: Math.max(340, 260),
			height: 240
		});
		return () => handle.destroy();
	});

	function pitchActive(pitchClass: number): boolean {
		return activePitchClasses.has(pitchClass);
	}

	function play() {
		if (playable && displayedNotes.length > 0) {
			audio.playChordNotes(displayedNotes);
		}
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
			class="relative flex h-44 w-full max-w-2xl overflow-hidden rounded-lg border bg-card select-none"
			data-testid="chord-representation-keyboard"
		>
			{#each whiteKeys as key (key.name)}
				<div
					class={[
						'relative flex flex-1 flex-col items-end justify-end border-r p-2 text-xs font-medium transition-colors last:border-r-0',
						pitchActive(key.pitchClass)
							? 'bg-primary text-primary-foreground'
							: 'bg-background text-muted-foreground'
					]}
					data-testid={`chord-representation-key-${key.name}`}
					data-active={pitchActive(key.pitchClass) ? 'true' : 'false'}
				>
					<span>{key.name}</span>
				</div>
			{/each}
			{#each blackKeys as key (key.name)}
				<span
					class={[
						'pointer-events-none absolute top-0 h-24 w-[8%] -translate-x-1/2 rounded-b-md border border-zinc-800',
						pitchActive(key.pitchClass) ? 'bg-primary' : 'bg-zinc-900'
					]}
					style={`left: ${key.left}%`}
					aria-hidden="true"
					data-testid={`chord-representation-black-key-${key.name}`}
					data-active={pitchActive(key.pitchClass) ? 'true' : 'false'}
				></span>
			{/each}
		</div>
		<div class="flex flex-wrap gap-1.5" data-testid="chord-representation-notes">
			{#each displayedNotes as note (note.id)}
				<span
					class={[
						'rounded-full border px-2.5 py-0.5 text-xs font-medium',
						activeIds.has(note.id)
							? 'border-primary bg-primary/10 text-foreground'
							: 'bg-card text-muted-foreground'
					]}
					data-note-id={note.id}
				>
					{chordNoteLabel(note)}
				</span>
			{/each}
		</div>
	{:else if representation === 'degrees'}
		<div class="flex flex-wrap gap-2" data-testid="chord-representation-degrees">
			{#each displayedNotes as note (note.id)}
				<div
					class="flex min-w-16 flex-col items-center gap-0.5 rounded-lg border border-primary bg-primary/10 px-3 py-2 text-sm font-medium"
					data-note-id={note.id}
				>
					<span class="text-base font-semibold">{note.chordDegree}</span>
					<span class="text-[0.68rem] text-muted-foreground">{chordNoteLabel(note)}</span>
				</div>
			{/each}
		</div>
	{:else if representation === 'audio'}
		<div
			class="flex items-center justify-center rounded-lg border border-dashed bg-muted/40 p-6 text-sm text-muted-foreground"
			data-testid="chord-representation-audio"
		>
			{m.representation_audio()}
		</div>
	{:else}
		<div class="flex flex-wrap gap-2" data-testid={`chord-representation-${representation}`}>
			{#each displayedNotes as note (note.id)}
				<span
					class="rounded-lg border border-primary bg-primary/10 px-3 py-2 text-sm font-medium"
					data-note-id={note.id}
				>
					{chordNoteLabel(note)}
				</span>
			{/each}
		</div>
	{/if}

	{#if showPlayButton && playable && displayedNotes.length > 0}
		<div>
			<button
				type="button"
				class="rounded-md border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
				data-testid="chord-representation-play"
				onclick={play}
			>
				▶ {playLabel ?? m.explore_chords_play_chord()}
			</button>
		</div>
	{/if}
</div>
