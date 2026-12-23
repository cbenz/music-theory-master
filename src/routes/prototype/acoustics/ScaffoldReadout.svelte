<script lang="ts">
	import {
		ENVELOPE_HOLD_SECONDS,
		formatPercent,
		formatSeconds,
		type ReadoutState,
		waveLabel
	} from './types.ts';

	let { state, variant }: { state: ReadoutState; variant: string } = $props();
</script>

<div
	class="rounded-lg border border-dashed border-amber-600/60 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-400/50 dark:bg-amber-950/25 dark:text-amber-50"
	data-testid="prototype-readout"
>
	<div class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
		<span
			class="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase"
		>
			Scaffold prototype
		</span>
		<span class="text-[11px] font-semibold tracking-wide uppercase">Readout — état en mémoire</span>
		<span class="text-[10px] opacity-70">variante {variant} · non persisté</span>
	</div>
	<dl class="grid gap-x-5 gap-y-1 font-mono text-[11px] sm:grid-cols-2 lg:grid-cols-3">
		<div class="flex gap-1.5">
			<dt class="opacity-60">frequency:</dt>
			<dd class="font-semibold">{Math.round(state.frequency)} Hz</dd>
		</div>
		<div class="flex gap-1.5">
			<dt class="opacity-60">amplitude:</dt>
			<dd class="font-semibold">{formatPercent(state.amplitude)}</dd>
		</div>
		<div class="flex gap-1.5">
			<dt class="opacity-60">view:</dt>
			<dd class="font-semibold">{state.view}</dd>
		</div>
		<div class="flex gap-1.5">
			<dt class="opacity-60">playing:</dt>
			<dd class={['font-semibold', state.playing ? 'text-emerald-700 dark:text-emerald-400' : '']}>
				{state.playing ? 'oui' : 'non'}
			</dd>
		</div>
		<div class="flex gap-1.5 sm:col-span-2 lg:col-span-2">
			<dt class="opacity-60">envelope:</dt>
			<dd class="font-semibold">
				A {formatSeconds(state.envelope.attack)} · D {formatSeconds(state.envelope.decay)} · S {formatPercent(
					state.envelope.sustain
				)} · R {formatSeconds(state.envelope.release)} (maintien {formatSeconds(
					ENVELOPE_HOLD_SECONDS
				)})
			</dd>
		</div>
		<div class="flex gap-1.5 sm:col-span-2 lg:col-span-3">
			<dt class="shrink-0 opacity-60">oscillators ({state.oscillators.length}):</dt>
			<dd class="flex flex-wrap gap-x-2 gap-y-0.5 font-semibold">
				{#each state.oscillators as oscillator (oscillator.id)}
					<span>
						{Math.round(oscillator.frequency)} Hz · {waveLabel(oscillator.waveform)} · {formatPercent(
							oscillator.amplitude
						)}
					</span>
				{/each}
			</dd>
		</div>
	</dl>
</div>
