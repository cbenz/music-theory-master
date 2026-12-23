<script lang="ts">
	import { NOTE_NAMES, type NoteName } from './mock-questions';

	// One-octave white-key piano geometry reused from the tutorial prototype.
	// Black keys are decorative and pointer-events-none.

	let {
		selected = [],
		verdict,
		disabled = false,
		prefix = 'note',
		ariaLabel = 'Clavier d’une octave',
		onnoteclick
	}: {
		selected?: readonly NoteName[];
		verdict?: boolean;
		disabled?: boolean;
		prefix?: string;
		ariaLabel?: string;
		onnoteclick: (note: NoteName) => void;
	} = $props();

	const whiteKeys = NOTE_NAMES;
	const whiteKeyCount = whiteKeys.length;
	const whiteWidth = 100 / whiteKeyCount;
	const blackWidth = whiteWidth * 0.53;
	const blackKeys = [0, 1, 3, 4, 5];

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

	function keyClass(note: NoteName): string {
		const base =
			'relative flex h-full min-w-0 flex-col items-center justify-end overflow-hidden border-r border-border px-0.5 transition-colors last:border-r-0 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60';
		if (!selected.includes(note)) {
			return `${base} bg-card text-foreground hover:bg-accent`;
		}
		if (verdict === true) {
			return `${base} bg-emerald-50 text-emerald-900 ring-2 ring-emerald-600 ring-inset`;
		}
		if (verdict === false) {
			return `${base} bg-red-50 text-red-900 ring-2 ring-red-600 ring-inset`;
		}
		return `${base} bg-accent text-foreground ring-2 ring-primary ring-inset`;
	}
</script>

<div class="w-full select-none" data-testid={`keyboard-${prefix}`}>
	<div class="relative w-full">
		<div
			class="grid h-[7.5rem] w-full grid-cols-7 overflow-hidden rounded-b-lg border border-border bg-card shadow-sm"
			role="group"
			aria-label={ariaLabel}
		>
			{#each whiteKeys as key (key)}
				<button
					type="button"
					class={keyClass(key)}
					aria-label={key}
					aria-pressed={selected.includes(key)}
					{disabled}
					data-testid={`piano-key-${prefix}-${key}`}
					onclick={() => onnoteclick(key)}
				>
					<span class="pointer-events-none pb-2 text-[11px] leading-none font-semibold sm:text-xs">
						{key}
					</span>
				</button>
			{/each}
		</div>
		{#each blackKeys as afterWhite (afterWhite)}
			<div
				aria-hidden="true"
				class="pointer-events-none absolute top-0 z-10 rounded-b-md border border-slate-950 bg-gradient-to-b from-slate-800 to-slate-950 shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
				style:left={`${blackKeyLeft(afterWhite)}%`}
				style:width={`${blackWidth}%`}
				style:height="60%"
			></div>
		{/each}
	</div>
</div>
