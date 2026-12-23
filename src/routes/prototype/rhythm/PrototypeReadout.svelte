<script lang="ts">
	let {
		variant,
		patternLabel,
		tempo,
		layerLabel,
		wrapMode,
		lastTap,
		lastLabel = 'dernière frappe',
		layerLabelTitle = 'pistes 3:2',
		extra = ''
	}: {
		variant: 'D' | 'E';
		patternLabel: string;
		tempo: number;
		layerLabel: string;
		wrapMode: string;
		lastTap: string;
		lastLabel?: string;
		layerLabelTitle?: string;
		extra?: string;
	} = $props();
</script>

<div
	class="mb-6 rounded-lg border border-dashed border-amber-600/60 bg-amber-500/10 px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground/85"
	data-testid="prototype-readout"
>
	<div
		class="mb-1 flex flex-wrap items-center gap-2 font-sans text-[10px] font-semibold tracking-wider uppercase"
	>
		<span class="rounded bg-amber-500/25 px-1.5 py-0.5 text-amber-900 dark:text-amber-200">
			Scaffold prototype
		</span>
		<span class="rounded border border-amber-600/40 px-1.5 py-0.5 font-mono normal-case">
			prototype jetable · état en mémoire · aucune persistance
		</span>
	</div>
	<div class="flex flex-wrap gap-x-3 gap-y-1">
		<span data-testid="readout-variant">
			<span class="font-sans font-semibold">variante</span>
			{variant}
		</span>
		<span data-testid="readout-pattern">
			<span class="font-sans font-semibold">motif</span>
			{patternLabel}
		</span>
		<span data-testid="readout-tempo">
			<span class="font-sans font-semibold">tempo</span>
			{tempo} BPM
		</span>
		<span data-testid="readout-layer">
			<span class="font-sans font-semibold">{layerLabelTitle}</span>
			{layerLabel}
		</span>
		<span data-testid="readout-wrap">
			<span class="font-sans font-semibold">enroulement</span>
			{wrapMode}
		</span>
		<span data-testid="readout-last-tap">
			<span class="font-sans font-semibold">{lastLabel}</span>
			{lastTap}
		</span>
		{#if extra}
			<span data-testid="readout-extra">
				<span class="font-sans font-semibold">lecture</span>
				{extra}
			</span>
		{/if}
	</div>
</div>
