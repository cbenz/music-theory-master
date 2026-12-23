<script lang="ts">
	import type { QuestionVisual } from './mock-questions';

	let { visual, class: className = '' }: { visual: QuestionVisual; class?: string } = $props();

	const noteY = $derived(visual.kind === 'note' ? (visual.position === 'line1' ? 88 : 82) : 88);
</script>

{#if visual.kind === 'note'}
	<div
		class={[
			'inline-flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-4',
			className
		]}
		data-testid="figure-note"
	>
		<svg
			viewBox="0 0 240 128"
			class="h-28 w-56 max-w-full text-foreground"
			role="img"
			aria-label={visual.accidental
				? 'Portée en clé de sol avec une note altérée'
				: 'Portée en clé de sol avec une note sur la première ligne'}
		>
			<g stroke="currentColor" stroke-width="1.5" opacity="0.7">
				{#each [40, 52, 64, 76, 88] as y (y)}
					<line x1="54" x2="224" {y} />
				{/each}
			</g>
			<path
				d="M 26 98 C 10 92 10 72 26 66 C 46 58 54 80 38 90 C 24 98 20 112 36 118 C 56 126 68 104 62 78 C 56 50 46 28 36 16 C 32 10 24 14 23 24 C 20 48 28 84 34 108"
				fill="none"
				stroke="currentColor"
				stroke-width="4"
				stroke-linecap="round"
				opacity="0.85"
			/>
			{#if visual.accidental}
				<text x="102" y={noteY + 9} font-size="30" font-family="Georgia, serif" fill="currentColor">
					{visual.accidental}
				</text>
			{/if}
			<ellipse
				cx="142"
				cy={noteY}
				rx="9.5"
				ry="7"
				fill="currentColor"
				transform={`rotate(-18 142 ${noteY})`}
			/>
			<line
				x1="150.5"
				y1={noteY - 1}
				x2="150.5"
				y2={noteY - 42}
				stroke="currentColor"
				stroke-width="2.5"
			/>
		</svg>
		<span class="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
			Clé de sol
		</span>
	</div>
{:else if visual.kind === 'interval'}
	<div
		class={[
			'inline-flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-4',
			className
		]}
		data-testid="figure-interval"
	>
		<div class="flex items-center gap-4">
			<span class="rounded-full border-2 border-primary px-3 py-1 text-sm font-semibold">
				{visual.root}
			</span>
			<span class="flex items-center gap-1 text-primary/70" aria-hidden="true">
				<span class="h-5 w-px bg-current"></span>
				<span class="h-px w-12 bg-current"></span>
				<span class="h-5 w-px bg-current"></span>
			</span>
			<span class="rounded-full border-2 border-primary px-3 py-1 text-sm font-semibold">
				{visual.second}
			</span>
		</div>
	</div>
{:else if visual.kind === 'chord'}
	<div
		class={[
			'inline-flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-4',
			className
		]}
		data-testid="figure-chord"
		aria-label={`Accord composé des notes ${visual.notes.join(', ')} du grave à l’aigu`}
	>
		<div class="flex flex-row flex-wrap items-center justify-center gap-1.5">
			{#each visual.notes as note (note)}
				<span
					class="mx-auto w-fit rounded-full border-2 border-primary px-3 py-0.5 text-sm font-semibold"
				>
					{note}
				</span>
			{/each}
		</div>
		<span class="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
			Notes de l’accord
		</span>
	</div>
{:else}
	<div class={className}></div>
{/if}
