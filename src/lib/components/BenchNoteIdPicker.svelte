<script lang="ts">
	import type { NoteNaming } from '#lib/domain/index.ts';
	import NoteName from './NoteName.svelte';
	import { Button } from './ui/button/index.ts';
	import type { RepresentationNote } from './representations/piano-layout.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		label,
		notes,
		selectedIds,
		selectAllWhenNull = false,
		selectedClass,
		noteNaming = 'letters',
		testIdPrefix,
		containerTestId,
		canClear,
		onToggle,
		onClear
	}: {
		label: string;
		notes: readonly RepresentationNote[];
		selectedIds: readonly string[] | null;
		selectAllWhenNull?: boolean;
		selectedClass: string;
		noteNaming?: NoteNaming;
		testIdPrefix: string;
		containerTestId: string;
		canClear: boolean;
		onToggle: (note: RepresentationNote) => void;
		onClear: () => void;
	} = $props();

	function isSelected(note: RepresentationNote): boolean {
		if (selectedIds === null) return selectAllWhenNull;
		return selectedIds.includes(note.id);
	}
</script>

<div class="flex flex-col gap-2" data-testid={containerTestId}>
	<code class="font-mono text-xs text-muted-foreground">{label}</code>
	<div class="flex items-start gap-2">
		<div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5" role="group" aria-label={label}>
			{#each notes as note (note.id)}
				<Button
					variant="outline"
					size="sm"
					class={[
						'h-11 min-w-11 px-2 text-xs sm:h-8 sm:min-w-10',
						isSelected(note) ? selectedClass : ''
					]}
					aria-pressed={isSelected(note)}
					onclick={() => onToggle(note)}
					data-testid={`${testIdPrefix}-${note.id}`}
				>
					<NoteName note={note.name} naming={noteNaming} />
				</Button>
			{/each}
		</div>
		<Button
			variant="ghost"
			size="sm"
			class={['h-11 shrink-0 px-2 text-xs sm:h-8', canClear ? '' : 'invisible']}
			disabled={!canClear}
			tabindex={canClear ? undefined : -1}
			aria-hidden={canClear ? undefined : 'true'}
			onclick={() => onClear()}
			data-testid={`${testIdPrefix}-clear`}
		>
			{m.bench_clear()}
		</Button>
	</div>
</div>
