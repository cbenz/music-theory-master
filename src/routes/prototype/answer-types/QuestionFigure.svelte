<script lang="ts">
	import type { QuestionVisual } from './mock-questions';

	let { visual, class: className = '' }: { visual: QuestionVisual; class?: string } = $props();
</script>

{#if visual.kind === 'note'}
	<div
		class={[
			'inline-flex flex-col items-center gap-1 rounded-xl border bg-card px-5 py-3',
			className
		]}
		data-testid="figure-note"
	>
		<svg
			viewBox="0 0 180 96"
			class="h-20 w-40 text-foreground"
			role="img"
			aria-label="Portée en clé de sol avec une note sur la première ligne"
		>
			{#each [24, 36, 48, 60, 72] as y (y)}
				<line x1="28" x2="168" {y} stroke="currentColor" stroke-width="1" opacity="0.55" />
			{/each}
			<text x="8" y="64" font-size="42" fill="currentColor" opacity="0.75">𝄞</text>
			<ellipse
				cx="112"
				cy="72"
				rx="8"
				ry="5.5"
				fill="currentColor"
				transform="rotate(-18 112 72)"
			/>
			<line x1="119" y1="71" x2="119" y2="40" stroke="currentColor" stroke-width="2" />
		</svg>
		<span class="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
			Clé de sol
		</span>
	</div>
{:else if visual.kind === 'interval'}
	<div
		class={[
			'inline-flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-3',
			className
		]}
		data-testid="figure-interval"
	>
		<div class="flex items-center gap-4">
			<span class="rounded-full border-2 border-primary px-3 py-1 text-sm font-semibold">
				{visual.root}
			</span>
			<span class="h-px w-12 bg-border"></span>
			<span class="rounded-full border-2 border-primary px-3 py-1 text-sm font-semibold">
				{visual.second}
			</span>
		</div>
		<span class="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
			{visual.root} → {visual.second}
		</span>
	</div>
{:else if visual.kind === 'chord'}
	<div
		class={[
			'inline-flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-3',
			className
		]}
		data-testid="figure-chord"
	>
		<div class="flex flex-col gap-1.5">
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
