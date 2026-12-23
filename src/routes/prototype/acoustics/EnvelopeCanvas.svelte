<script lang="ts">
	import { ENVELOPE_HOLD_SECONDS, type Envelope } from './types.ts';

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
		const total = Math.max(0.05, env.attack + env.decay + hold + env.release);
		const sustain = Math.min(1, Math.max(0, env.sustain));
		const sustainY = baseline - sustain * (baseline - peak);
		const x0 = left;
		const x1 = left + (env.attack / total) * width;
		const x2 = left + ((env.attack + env.decay) / total) * width;
		const x3 = left + ((env.attack + env.decay + hold) / total) * width;
		const x4 = left + width;
		const path = `M ${x0} ${baseline} L ${x1} ${peak} L ${x2} ${sustainY} L ${x3} ${sustainY} L ${x4} ${baseline}`;
		const fill = `${path} L ${x4} ${baseline} Z`;
		const centers = [
			{ label: 'A', x: (x0 + x1) / 2 },
			{ label: 'D', x: (x1 + x2) / 2 },
			{ label: 'S', x: (x2 + x3) / 2 },
			{ label: 'R', x: (x3 + x4) / 2 }
		];
		// Keys are fixed stage names so a zero-duration stage (duplicate x) never breaks keyed each.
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
		let y: number;
		if (t <= env.attack) {
			y = baseline + (peak - baseline) * (env.attack > 0 ? t / env.attack : 1);
		} else if (t <= env.attack + env.decay) {
			const local = t - env.attack;
			y = peak + (g.sustainY - peak) * (env.decay > 0 ? local / env.decay : 1);
		} else if (t <= env.attack + env.decay + hold) {
			y = g.sustainY;
		} else {
			const local = t - env.attack - env.decay - hold;
			y =
				g.sustainY +
				(baseline - g.sustainY) * (env.release > 0 ? Math.min(1, local / env.release) : 1);
		}
		return { x, y };
	});
</script>

<div class={['flex flex-col gap-1.5', className]}>
	<svg
		viewBox="0 0 640 240"
		class="h-auto w-full"
		role="img"
		aria-label="Courbe d’enveloppe ADSR : attaque, décroissance, maintien, relâchement"
	>
		<rect x="0" y="0" width="640" height="240" fill="transparent"></rect>

		<!-- subtle stage bands make the four segments readable -->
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

		<!-- vertical dotted boundaries at each stage transition -->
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

		{#each geometry.centers as center (center.label)}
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
			niveau ↑
		</text>
		<text x={right} y={238} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
			temps →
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
		<span><span class="font-bold text-foreground">A</span> Attaque (montée)</span>
		<span><span class="font-bold text-foreground">D</span> Décroissance (chute)</span>
		<span><span class="font-bold text-foreground">S</span> Maintien (niveau)</span>
		<span><span class="font-bold text-foreground">R</span> Relâchement (extinction)</span>
	</div>
</div>
