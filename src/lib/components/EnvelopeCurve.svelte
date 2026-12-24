<script lang="ts">
	import { ENVELOPE_HOLD_SECONDS, type Envelope } from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		env,
		progress = null,
		class: className = ''
	}: {
		env: Envelope;
		progress?: number | null;
		class?: string;
	} = $props();

	const left = 34;
	const right = 622;
	const top = 24;
	const baseline = 194;
	const width = right - left;
	const peak = top;
	const hold = ENVELOPE_HOLD_SECONDS;

	const geometry = $derived.by(() => {
		const total = Math.max(
			0.05,
			Math.max(0, env.attack) + Math.max(0, env.decay) + hold + Math.max(0, env.release)
		);
		const sustain = Math.min(1, Math.max(0, env.sustain));
		const sustainY = baseline - sustain * (baseline - peak);
		const x0 = left;
		const x1 = left + (Math.max(0, env.attack) / total) * width;
		const x2 = left + ((Math.max(0, env.attack) + Math.max(0, env.decay)) / total) * width;
		const x3 = left + ((Math.max(0, env.attack) + Math.max(0, env.decay) + hold) / total) * width;
		const x4 = left + width;
		const path = `M ${x0} ${baseline} L ${x1} ${peak} L ${x2} ${sustainY} L ${x3} ${sustainY} L ${x4} ${baseline}`;
		const fill = `${path} L ${x4} ${baseline} Z`;
		const centers = [
			{ key: 'attack', label: 'A', x: (x0 + x1) / 2 },
			{ key: 'decay', label: 'D', x: (x1 + x2) / 2 },
			{ key: 'sustain', label: 'S', x: (x2 + x3) / 2 },
			{ key: 'release', label: 'R', x: (x3 + x4) / 2 }
		];
		// Fixed keys so a zero-duration stage (duplicate x) never breaks keyed each.
		const separators = [
			{ key: 'after-a', x: x1 },
			{ key: 'after-d', x: x2 },
			{ key: 'after-s', x: x3 }
		];
		const bands = [
			{ key: 'band-a', x: x0, width: x1 - x0, opacity: 0.32 },
			{ key: 'band-d', x: x1, width: x2 - x1, opacity: 0.16 },
			{ key: 'band-s', x: x2, width: x3 - x2, opacity: 0.32 },
			{ key: 'band-r', x: x3, width: x4 - x3, opacity: 0.16 }
		];
		return { total, sustainY, x0, x1, x2, x3, x4, path, fill, centers, separators, bands };
	});

	const playhead = $derived.by(() => {
		if (progress === null) return null;
		const p = Math.min(1, Math.max(0, progress));
		const g = geometry;
		const x = g.x0 + p * width;
		const t = p * g.total;
		const attack = Math.max(0, env.attack);
		const decay = Math.max(0, env.decay);
		const release = Math.max(0, env.release);
		let y: number;
		if (t <= attack) {
			y = baseline + (peak - baseline) * (attack > 0 ? t / attack : 1);
		} else if (t <= attack + decay) {
			const local = t - attack;
			y = peak + (g.sustainY - peak) * (decay > 0 ? local / decay : 1);
		} else if (t <= attack + decay + hold) {
			y = g.sustainY;
		} else {
			const local = t - attack - decay - hold;
			y = g.sustainY + (baseline - g.sustainY) * (release > 0 ? Math.min(1, local / release) : 1);
		}
		return { x, y };
	});
</script>

<div class={['flex flex-col gap-1.5', className]} data-testid="envelope-curve">
	<svg viewBox="0 0 640 240" class="h-auto w-full" role="img" aria-label={m.envelope_curve_label()}>
		{#each geometry.bands as band (band.key)}
			<rect
				x={band.x}
				y={top}
				width={Math.max(0, band.width)}
				height={baseline - top}
				fill="var(--muted)"
				opacity={band.opacity}
			></rect>
		{/each}

		{#each [0.25, 0.5, 0.75] as line (line)}
			<line
				x1={left}
				x2={right}
				y1={baseline - line * (baseline - peak)}
				y2={baseline - line * (baseline - peak)}
				stroke="var(--border)"
				stroke-width="1"
				stroke-dasharray="3 4"
			></line>
		{/each}
		<line x1={left} x2={right} y1={baseline} y2={baseline} stroke="var(--border)" stroke-width="1.5"
		></line>
		<line x1={left} x2={left} y1={top} y2={baseline} stroke="var(--border)" stroke-width="1.5"
		></line>

		{#each geometry.separators as separator (separator.key)}
			<line
				x1={separator.x}
				x2={separator.x}
				y1={top - 4}
				y2={baseline + 8}
				stroke="var(--muted-foreground)"
				stroke-opacity="0.7"
				stroke-width="1.2"
				stroke-dasharray="4 4"
			></line>
		{/each}

		<path d={geometry.fill} fill="var(--primary)" fill-opacity="0.08"></path>
		<path
			d={geometry.path}
			fill="none"
			stroke="var(--primary)"
			stroke-width="3"
			stroke-linejoin="round"
			stroke-linecap="round"
		></path>

		{#each geometry.centers as center (center.key)}
			<text
				x={center.x}
				y={218}
				text-anchor="middle"
				font-size="12"
				font-weight="700"
				fill="var(--foreground)"
			>
				{center.label}
			</text>
		{/each}
		<text x={right} y={16} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
			{m.envelope_axis_level()}
		</text>
		<text x={right} y={238} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
			{m.envelope_axis_time()}
		</text>

		{#if playhead}
			<line
				x1={playhead.x}
				x2={playhead.x}
				y1={top - 6}
				y2={baseline + 6}
				stroke="var(--destructive)"
				stroke-width="1.5"
			></line>
			<circle cx={playhead.x} cy={playhead.y} r="4" fill="var(--destructive)"></circle>
		{/if}
	</svg>

	<div
		class="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] leading-snug text-muted-foreground sm:grid-cols-4"
		aria-hidden="true"
	>
		<span><span class="font-bold text-foreground">A</span> {m.envelope_stage_attack()}</span>
		<span><span class="font-bold text-foreground">D</span> {m.envelope_stage_decay()}</span>
		<span><span class="font-bold text-foreground">S</span> {m.envelope_stage_sustain()}</span>
		<span><span class="font-bold text-foreground">R</span> {m.envelope_stage_release()}</span>
	</div>
</div>
