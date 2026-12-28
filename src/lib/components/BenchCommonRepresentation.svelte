<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { createAuditionPlayer } from '#lib/audio/audition-player.svelte.ts';
	import PianoKeyboard from './representations/PianoKeyboard.svelte';
	import PianoRoll from './representations/PianoRoll.svelte';
	import StaffNotation from './representations/StaffNotation.svelte';
	import type { RepresentationNote } from './representations/piano-layout.ts';
	import {
		selectedAfterSelect,
		selectionKeysAfterMove,
		type SelectionOptions
	} from './representations/selection.ts';
	import { createSpelledNote, spelledNoteFromId, type NoteName } from '#lib/domain/index.ts';
	import type { StaffAdapterNote, StaffNoteMove } from '#lib/representation/staff-adapter.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import * as Tabs from '#lib/components/ui/tabs/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	const COMMON_REPRESENTATIONS = ['keyboard', 'piano-roll', 'staff'] as const;
	const COMMON_PROPS = {
		disabled: 'disabled',
		selectable: 'selectable',
		editable: 'editable',
		playable: 'playable'
	} as const;
	type CommonRepresentationId = (typeof COMMON_REPRESENTATIONS)[number];

	let {
		initialNotes,
		initialSelectedIds = []
	}: {
		initialNotes: readonly RepresentationNote[];
		initialSelectedIds?: readonly string[];
	} = $props();

	let activeRepresentation = $state<CommonRepresentationId>('keyboard');
	let sharedNotes = $state<RepresentationNote[]>(
		untrack(() => initialNotes.map((note) => ({ ...note })))
	);
	let selectedIds = $state<string[]>(untrack(() => [...initialSelectedIds]));
	let selectable = $state(true);
	let editable = $state(false);
	let disabled = $state(false);
	let playable = $state(false);
	const auditionPlayer = createAuditionPlayer();
	onDestroy(() => auditionPlayer.destroy());

	const staffNotes = $derived(sharedNotes.map(toStaffNote));

	const sharedPropsTitle = $derived.by(() => {
		const parts = [
			`notes={${formatPropIds(sharedNotes.map((note) => note.id))}}`,
			`selectedIds={${formatPropIds(selectedIds)}}`
		];
		if (disabled) parts.push(COMMON_PROPS.disabled);
		if (!selectable) parts.push(`${COMMON_PROPS.selectable}={false}`);
		if (editable) parts.push(COMMON_PROPS.editable);
		if (playable) parts.push(COMMON_PROPS.playable);
		return parts.join(' ');
	});

	function formatPropIds(ids: readonly string[]): string {
		return `[${ids.map((id) => `'${id}'`).join(', ')}]`;
	}

	function toStaffNote(note: RepresentationNote): StaffAdapterNote {
		const spelled = spelledNoteFromId(note.id);
		const accidental = spelled?.accidental ?? ('accidental' in note ? note.accidental : 0);
		const letter = spelled?.letter ?? ('letter' in note ? note.letter : note.name[0]) ?? 'C';
		return {
			id: note.id,
			name: letter,
			octave: note.octave,
			...(accidental !== 0 ? { accidental } : {})
		};
	}

	function fromStaffNote(note: StaffAdapterNote): RepresentationNote {
		return (
			spelledNoteFromId(`${note.name}${note.octave}`) ??
			createSpelledNote((note.name[0] ?? 'C') as NoteName, note.accidental ?? 0, note.octave)
		);
	}

	function selectSharedNote(note: RepresentationNote, options?: SelectionOptions) {
		selectedIds = selectedAfterSelect(selectedIds, note.id, options?.additive ?? false);
	}

	function selectSharedNoteId(id: string, options?: SelectionOptions) {
		selectedIds = selectedAfterSelect(selectedIds, id, options?.additive ?? false);
	}

	function updateSharedNote(next: StaffAdapterNote, previousId?: string) {
		const index = staffNotes.findIndex((note) => note.id === (previousId ?? next.id));
		if (index === -1) return;
		const updated = fromStaffNote(next);
		sharedNotes = sharedNotes.map((note, noteIndex) => (noteIndex === index ? updated : note));
		if (previousId && previousId !== updated.id) {
			selectedIds = selectedIds.map((id) => (id === previousId ? updated.id : id));
		}
	}

	function moveSharedNote(move: StaffNoteMove) {
		const before = staffNotes;
		const next = sharedNotes.map((note) => ({ ...note }));
		const [moved] = next.splice(move.fromIndex, 1);
		if (!moved) return;
		const updated = fromStaffNote(move.note);
		next.splice(move.toIndex, 0, updated);
		sharedNotes = next;
		selectedIds = selectionKeysAfterMove({
			before,
			after: next.map(toStaffNote),
			fromIndex: move.fromIndex,
			toIndex: move.toIndex,
			selectedKeys: selectedIds
		});
	}

	function reset() {
		activeRepresentation = 'keyboard';
		sharedNotes = initialNotes.map((note) => ({ ...note }));
		selectedIds = [...initialSelectedIds];
		selectable = true;
		editable = false;
		disabled = false;
		playable = false;
		auditionPlayer.releaseAll();
	}
</script>

<div class="flex flex-col gap-3" data-testid="bench-common-interface">
	<p class="text-xs text-muted-foreground">{m.bench_common_representation_description()}</p>
	<div class="flex flex-col gap-2">
		<h3 class="text-sm font-medium text-muted-foreground">{m.bench_variant_interactive()}</h3>
		<Tabs.Root
			value={activeRepresentation}
			onValueChange={(value: string) => {
				if ((COMMON_REPRESENTATIONS as readonly string[]).includes(value)) {
					activeRepresentation = value as CommonRepresentationId;
				}
			}}
		>
			<Tabs.List aria-label={m.representation_switch_label()}>
				{#each COMMON_REPRESENTATIONS as representation (representation)}
					<Tabs.Trigger
						value={representation}
						data-testid={`bench-common-representation-${representation}`}
					>
						{representationLabel(representation)}
					</Tabs.Trigger>
				{/each}
			</Tabs.List>
		</Tabs.Root>
		{#if activeRepresentation === 'keyboard'}
			<PianoKeyboard
				notes={sharedNotes}
				{selectedIds}
				{disabled}
				{selectable}
				{editable}
				{playable}
				pressedIds={auditionPlayer.pressedIds}
				testIdPrefix="bench-common-key"
				containerTestId="bench-common-keyboard"
				onNotePressStart={(note: RepresentationNote) => auditionPlayer.press(note)}
				onNotePressEnd={(note: RepresentationNote) => auditionPlayer.release(note.id)}
				onNoteSelect={selectSharedNote}
			/>
		{:else if activeRepresentation === 'piano-roll'}
			<PianoRoll
				notes={sharedNotes}
				{selectedIds}
				{disabled}
				{selectable}
				{editable}
				testIdPrefix="bench-common-roll-cell"
				containerTestId="bench-common-piano-roll"
				onNoteSelect={selectSharedNote}
				onSelectionChange={(ids: readonly string[]) => (selectedIds = [...ids])}
			/>
		{:else}
			<StaffNotation
				notes={staffNotes}
				{selectedIds}
				{disabled}
				{selectable}
				{editable}
				containerTestId="bench-common-staff"
				onNoteSelect={selectSharedNoteId}
				onNoteUpdate={updateSharedNote}
				onSelectionChange={(ids: readonly string[]) => (selectedIds = [...ids])}
				onNoteMove={moveSharedNote}
			/>
		{/if}
	</div>
	<div class="flex flex-col gap-3 rounded-lg border border-dashed bg-muted/30 p-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				{m.bench_state_toolbar()}
			</span>
			<div class="flex flex-wrap items-center gap-2">
				<code
					class="font-mono text-xs break-all text-muted-foreground"
					data-testid="bench-common-live-props"
				>
					{sharedPropsTitle}
				</code>
				<Button
					variant="outline"
					size="sm"
					class="h-7 px-2 text-xs"
					onclick={reset}
					data-testid="bench-common-reset"
				>
					{m.bench_common_reset()}
				</Button>
			</div>
		</div>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
			<label class="flex items-center gap-2 text-sm">
				<Switch bind:checked={selectable} data-testid="bench-common-selectable-switch" />
				<code class="font-mono text-xs text-muted-foreground">{COMMON_PROPS.selectable}</code>
			</label>
			<label class="flex items-center gap-2 text-sm">
				<Switch bind:checked={editable} data-testid="bench-common-editable-switch" />
				<code class="font-mono text-xs text-muted-foreground">{COMMON_PROPS.editable}</code>
			</label>
			<label class="flex items-center gap-2 text-sm">
				<Switch bind:checked={playable} data-testid="bench-common-playable-switch" />
				<code class="font-mono text-xs text-muted-foreground">{COMMON_PROPS.playable}</code>
			</label>
			<label class="flex items-center gap-2 text-sm">
				<Switch bind:checked={disabled} data-testid="bench-common-disabled-switch" />
				<code class="font-mono text-xs text-muted-foreground">{COMMON_PROPS.disabled}</code>
			</label>
		</div>
	</div>
</div>
