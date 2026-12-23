<script lang="ts">
	import { OSC_COLORS, WAVEFORMS, formatPercent, type Oscillator, type Waveform } from './types.ts';

	let {
		oscillator,
		index,
		canRemove,
		onUpdate,
		onRemove,
		compact = false
	}: {
		oscillator: Oscillator;
		index: number;
		canRemove: boolean;
		onUpdate: (patch: Partial<Omit<Oscillator, 'id'>>) => void;
		onRemove: () => void;
		compact?: boolean;
	} = $props();

	const color = $derived(OSC_COLORS[index % OSC_COLORS.length] ?? '#2563eb');
</script>

<div
	class={[
		'rounded-lg border border-l-4 bg-background/70 p-2.5',
		compact ? 'space-y-1.5' : 'space-y-2'
	]}
	style="border-left-color: {color}"
	data-testid={`oscillator-row-${index}`}
>
	<div class="flex items-center justify-between gap-2">
		<span class="flex items-center gap-1.5 text-xs font-semibold">
			<span class="h-2.5 w-2.5 rounded-full" style:background-color={color}></span>
			Oscillateur {index + 1}
		</span>
		<button
			type="button"
			class="rounded px-1.5 text-sm leading-none text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-30"
			disabled={!canRemove}
			aria-label={`Supprimer l’oscillateur ${index + 1}`}
			onclick={onRemove}
		>
			×
		</button>
	</div>

	<div class={compact ? 'grid gap-1.5' : 'grid gap-2 sm:grid-cols-2'}>
		<label class="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
			<span class="flex justify-between gap-2">
				Fréquence
				<span class="text-foreground tabular-nums">{Math.round(oscillator.frequency)} Hz</span>
			</span>
			<input
				type="range"
				min="60"
				max="1200"
				step="1"
				value={oscillator.frequency}
				oninput={(event) => onUpdate({ frequency: Number(event.currentTarget.value) })}
				class="h-1.5 w-full cursor-pointer accent-primary"
			/>
		</label>

		<label class="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
			<span class="flex justify-between gap-2">
				Amplitude
				<span class="text-foreground tabular-nums">{formatPercent(oscillator.amplitude)}</span>
			</span>
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				value={oscillator.amplitude}
				oninput={(event) => onUpdate({ amplitude: Number(event.currentTarget.value) })}
				class="h-1.5 w-full cursor-pointer accent-primary"
			/>
		</label>

		<label
			class={[
				'flex flex-col gap-1 text-[11px] font-medium text-muted-foreground',
				compact ? '' : 'sm:col-span-2'
			]}
		>
			Forme d’onde
			<select
				class="h-8 rounded-md border bg-card px-2 text-xs text-foreground"
				value={oscillator.waveform}
				onchange={(event) => onUpdate({ waveform: event.currentTarget.value as Waveform })}
			>
				{#each WAVEFORMS as waveform (waveform.value)}
					<option value={waveform.value}>{waveform.label}</option>
				{/each}
			</select>
		</label>
	</div>
</div>
