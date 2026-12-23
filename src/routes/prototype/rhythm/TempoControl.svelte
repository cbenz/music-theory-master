<script lang="ts">
	let {
		tempo,
		onchange,
		secondsPerMeasure,
		beatSeconds
	}: {
		tempo: number;
		onchange: (tempo: number) => void;
		secondsPerMeasure: string;
		beatSeconds: string;
	} = $props();

	const MIN_TEMPO = 40;
	const MAX_TEMPO = 180;

	function clampTempo(value: number): number {
		return Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, Math.round(value)));
	}

	function handleNumberChange(event: Event): void {
		const input = event.currentTarget as HTMLInputElement;
		const value = Number(input.value);
		if (Number.isFinite(value) && input.value.trim() !== '') {
			const next = clampTempo(value);
			onchange(next);
			input.value = String(next);
		} else {
			input.value = String(tempo);
		}
	}

	function handleSliderInput(event: Event): void {
		const value = Number((event.currentTarget as HTMLInputElement).value);
		if (Number.isFinite(value)) onchange(clampTempo(value));
	}
</script>

<div
	class="flex flex-col gap-2 rounded-xl border bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4"
>
	<div class="flex items-center gap-2">
		<label for="prototype-tempo-number" class="text-sm font-medium whitespace-nowrap">
			Tempo
		</label>
		<input
			id="prototype-tempo-number"
			type="number"
			min="40"
			max="180"
			step="1"
			inputmode="numeric"
			class="h-9 w-20 rounded-md border border-input bg-background px-2 text-right font-mono text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			value={tempo}
			onchange={handleNumberChange}
			aria-label="Tempo en BPM (saisie)"
		/>
		<span class="text-xs text-muted-foreground">BPM</span>
	</div>
	<input
		type="range"
		min="40"
		max="180"
		step="1"
		class="h-2 w-full min-w-32 flex-1 accent-[var(--primary)] sm:max-w-xs"
		value={tempo}
		oninput={handleSliderInput}
		aria-label="Tempo en BPM (curseur)"
	/>
	<span class="text-xs text-muted-foreground">
		1 temps = {beatSeconds} · 1 mesure = {secondsPerMeasure}
	</span>
</div>
