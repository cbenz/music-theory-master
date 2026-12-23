<script lang="ts">
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	let {
		selected = [],
		verdict,
		disabled = false,
		prefix = 'note',
		ariaLabel = 'Noms de notes',
		onnoteclick
	}: {
		selected?: readonly NoteName[];
		verdict?: boolean;
		disabled?: boolean;
		prefix?: string;
		ariaLabel?: string;
		onnoteclick: (note: NoteName) => void;
	} = $props();

	function buttonClass(note: NoteName): string {
		const base =
			'inline-flex min-w-11 items-center justify-center rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60';
		if (!selected.includes(note)) {
			return `${base} border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70`;
		}
		if (verdict === true) {
			return `${base} border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm`;
		}
		if (verdict === false) {
			return `${base} border-red-600 bg-red-50 text-red-900 shadow-sm`;
		}
		return `${base} border-primary bg-primary text-primary-foreground shadow-sm`;
	}
</script>

<div
	class="flex flex-wrap gap-1.5"
	role="group"
	aria-label={ariaLabel}
	data-testid={`note-buttons-${prefix}`}
>
	{#each NOTE_NAMES as note (note)}
		<button
			type="button"
			class={buttonClass(note)}
			aria-pressed={selected.includes(note)}
			{disabled}
			data-testid={`note-button-${prefix}-${note}`}
			onclick={() => onnoteclick(note)}
		>
			{note}
		</button>
	{/each}
</div>
