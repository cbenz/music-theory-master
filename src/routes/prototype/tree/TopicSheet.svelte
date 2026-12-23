<script lang="ts">
	import StatusDot from './StatusDot.svelte';
	import { type SectionNode, type TopicNode, type TreeNode } from './mock-data.ts';

	let {
		tree,
		expanded,
		selectedId,
		onToggle,
		onSelect,
		onClose
	}: {
		tree: TreeNode[];
		expanded: Record<string, boolean>;
		selectedId: string;
		onToggle: (id: string) => void;
		onSelect: (id: string) => void;
		onClose: () => void;
	} = $props();
</script>

{#snippet topicRow(topic: TopicNode)}
	<li>
		<button
			type="button"
			class={[
				'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
				topic.id === selectedId
					? 'bg-primary font-medium text-primary-foreground hover:bg-primary'
					: 'text-foreground'
			]}
			aria-current={topic.id === selectedId ? 'true' : undefined}
			onclick={() => onSelect(topic.id)}
		>
			<span class="min-w-0 flex-1">
				<span class="flex items-center gap-2">
					<span class="min-w-0 flex-1 truncate">{topic.title}</span>
					{#if topic.virtual}
						<span
							class={[
								'shrink-0 rounded-full px-1.5 py-0.5 text-[0.62rem] font-semibold tracking-wide uppercase',
								topic.id === selectedId
									? 'bg-primary-foreground/20 text-primary-foreground'
									: 'bg-secondary text-muted-foreground'
							]}
						>
							Virtuel
						</span>
					{/if}
					<StatusDot status={topic.status} />
				</span>
				<span
					class={[
						'mt-0.5 block text-[0.68rem] font-normal',
						topic.id === selectedId ? 'text-primary-foreground/75' : 'text-muted-foreground'
					]}
				>
					{topic.description}
				</span>
			</span>
		</button>
	</li>
{/snippet}

{#snippet sectionBranch(section: SectionNode, depth: number)}
	<li>
		<button
			type="button"
			class="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-semibold transition-colors hover:bg-accent"
			style:padding-left={`${0.5 + depth * 0.75}rem`}
			aria-expanded={expanded[section.id] ?? false}
			onclick={() => onToggle(section.id)}
		>
			<span
				class={[
					'inline-block w-3 shrink-0 text-xs transition-transform',
					expanded[section.id] ? 'rotate-90' : ''
				]}
				aria-hidden="true"
			>
				›
			</span>
			<span class="min-w-0 flex-1">{section.title}</span>
			{#if section.virtual}
				<span
					class="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[0.62rem] font-semibold tracking-wide text-muted-foreground uppercase"
				>
					Virtuel
				</span>
			{/if}
		</button>
		{#if expanded[section.id]}
			<ul class="space-y-0.5">
				{#each section.children as child (child.id)}
					{#if child.kind === 'section'}
						{@render sectionBranch(child, depth + 1)}
					{:else}
						<li style:padding-left={`${depth * 0.75}rem`}>
							<ul class="space-y-0.5">
								{@render topicRow(child)}
							</ul>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<div class="fixed inset-0 z-40 flex justify-end">
	<button
		type="button"
		class="absolute inset-0 bg-foreground/25 backdrop-blur-[1px]"
		aria-label="Fermer l’arbre"
		onclick={onClose}
	></button>
	<aside
		class="relative flex h-full w-full max-w-sm flex-col border-l bg-background shadow-2xl"
		aria-label="Arbre des sujets"
	>
		<header class="flex items-center justify-between gap-3 border-b px-4 py-3">
			<div>
				<p class="text-[0.65rem] font-semibold tracking-widest text-muted-foreground uppercase">
					Prototype
				</p>
				<h2 class="text-base font-semibold">Arbre</h2>
			</div>
			<button
				type="button"
				class="rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-accent"
				onclick={onClose}
			>
				Fermer
			</button>
		</header>
		<div class="flex-1 overflow-y-auto p-2">
			<ul class="space-y-1">
				{#each tree as node (node.id)}
					{#if node.kind === 'section'}
						{@render sectionBranch(node, 0)}
					{/if}
				{/each}
			</ul>
		</div>
		<p class="border-t px-4 py-2 text-xs text-muted-foreground">
			Sélectionnez un sujet pour l’afficher dans l’aperçu.
		</p>
	</aside>
</div>
