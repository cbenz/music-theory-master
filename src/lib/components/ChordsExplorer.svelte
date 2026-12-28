<script lang="ts">
	import { RotateCw } from '@lucide/svelte';
	import ChordRepresentation from '#lib/components/ChordRepresentation.svelte';
	import NoteSelector from '#lib/components/NoteSelector.svelte';
	import {
		buildChord,
		CHORD_TYPES,
		getChordType,
		normalizeRepresentationList,
		parseChordRoot,
		resolveRepresentation,
		type ChordType,
		type NoteName,
		type Representation,
		type RepresentationSpec
	} from '#lib/domain/index.ts';
	import { chordInversionLabel, chordTypeLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		representations,
		requiresNotation = false,
		hideStaff = false,
		activeRepresentations = undefined
	}: {
		representations: RepresentationSpec;
		requiresNotation?: boolean;
		hideStaff?: boolean;
		activeRepresentations?: Representation[];
	} = $props();

	let root = $state<string>('C');
	let selectedType = $state<ChordType>('major');
	let inversion = $state(0);

	const visibleRepresentations = $derived(
		activeRepresentations && activeRepresentations.length > 0
			? normalizeRepresentationList(activeRepresentations)
			: [resolveRepresentation(representations, { hideStaff, requiresNotation })]
	);
	const typeDefinition = $derived(getChordType(selectedType));
	const maxInversion = $derived(typeDefinition.family === 'triad' ? 2 : 3);
	const effectiveInversion = $derived(Math.min(inversion, maxInversion));
	const chord = $derived(buildChord(root, selectedType, effectiveInversion));
	const triads = CHORD_TYPES.filter((definition) => definition.family === 'triad');
	const sevenths = CHORD_TYPES.filter((definition) => definition.family === 'seventh');

	const selectedRoot = $derived.by(() => {
		const parsed = parseChordRoot(root);
		return parsed ? { name: parsed.letter, accidental: parsed.accidental } : null;
	});

	function rootLabel(value: string): string {
		return value.replaceAll('#', '♯').replaceAll('b', '♭');
	}

	function selectRoot(answer: { name?: NoteName; accidental?: number }) {
		if (!answer.name) return;
		const accidental = answer.accidental ?? 0;
		root = `${answer.name}${
			accidental > 0 ? '#'.repeat(accidental) : accidental < 0 ? 'b'.repeat(-accidental) : ''
		}`;
	}

	function selectType(next: ChordType) {
		selectedType = next;
		const family = getChordType(next).family;
		inversion = Math.min(inversion, family === 'triad' ? 2 : 3);
	}

	function flipInversion() {
		inversion = (effectiveInversion + 1) % (maxInversion + 1);
	}
</script>

<div class="flex flex-col gap-6" data-testid="chords-explorer">
	<section class="flex flex-col gap-2" aria-labelledby="chord-root-heading">
		<h2 id="chord-root-heading" class="text-sm font-medium text-muted-foreground">
			{m.explore_chords_root_label()}
		</h2>
		<div data-testid="chord-root-options">
			<NoteSelector
				selected={selectedRoot}
				allowAccidentals
				allowNatural
				accidentalDisplay="symbols"
				testIdPrefix="chord-root"
				onSelect={selectRoot}
			/>
		</div>
	</section>

	<section class="flex flex-col gap-3" aria-labelledby="chord-type-heading">
		<h2 id="chord-type-heading" class="text-sm font-medium text-muted-foreground">
			{m.explore_chords_type_label()}
		</h2>
		<div class="flex flex-col gap-3" data-testid="chord-type-cards">
			{#each [{ label: m.explore_chords_triad_group(), types: triads }, { label: m.explore_chords_seventh_group(), types: sevenths }] as group (group.label)}
				<div class="flex flex-col gap-1.5">
					<span class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{group.label}
					</span>
					<div class="grid gap-2 sm:grid-cols-4">
						{#each group.types as definition (definition.id)}
							<button
								type="button"
								class={[
									'flex flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors',
									selectedType === definition.id
										? 'border-primary bg-primary/10'
										: 'bg-card hover:bg-accent'
								]}
								aria-pressed={selectedType === definition.id}
								data-testid={`chord-type-${definition.id}`}
								onclick={() => selectType(definition.id)}
							>
								<span class="text-sm font-semibold">{chordTypeLabel(definition.id)}</span>
								<span class="text-xs text-muted-foreground">
									{rootLabel(root)}
									{definition.symbolSuffix}
								</span>
							</button>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="flex flex-wrap items-center gap-3" aria-labelledby="chord-inversion-heading">
		<h2 id="chord-inversion-heading" class="text-sm font-medium text-muted-foreground">
			{m.explore_chords_inversion_label()}
		</h2>
		<span
			class="text-sm font-semibold"
			data-testid="chord-current-inversion"
			data-inversion={chord.inversion}
		>
			{chordInversionLabel(chord.inversion)}
		</span>
		<button
			type="button"
			class="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
			data-testid="chord-explore-flip-inversion"
			onclick={flipInversion}
		>
			<RotateCw class="h-4 w-4" aria-hidden="true" />
			{m.explore_chords_flip_inversion()}
		</button>
	</section>

	<div class="rounded-xl border bg-card/60 p-4" data-testid="chord-explore-display">
		<div class="flex flex-col gap-3" data-testid="synchronized-representations">
			{#each visibleRepresentations as representation (representation)}
				<section
					class="flex flex-col gap-2 rounded-lg border bg-card/40 p-3"
					data-representation={representation}
					data-testid={`synchronized-representation-${representation}`}
				>
					<ChordRepresentation {representation} {chord} playLabel={m.explore_chords_play_chord()} />
				</section>
			{/each}
		</div>
		<dl class="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t pt-3 text-sm">
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_chords_symbol_label()}</dt>
				<dd class="text-lg font-semibold" data-testid="chord-explore-symbol">{chord.symbol}</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_chords_notes_label()}</dt>
				<dd class="font-medium" data-testid="chord-explore-notes">
					{chord.inversionNotes.map((note) => note.spelling).join(' · ')}
				</dd>
			</div>
			<div class="flex items-baseline gap-2">
				<dt class="text-muted-foreground">{m.explore_chords_bass_label()}</dt>
				<dd class="font-medium" data-testid="chord-explore-bass">
					{chord.inversionNotes[0]?.spelling ?? ''}
				</dd>
			</div>
		</dl>
	</div>

	<p class="text-xs text-muted-foreground">{m.explore_chords_hint()}</p>
</div>
