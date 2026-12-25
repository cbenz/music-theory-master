<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import {
		contentCatalogV2,
		createDefaultUserData,
		deriveV2GuidedPath,
		getV2GuidedPathTopics,
		isV2MixedQuizAvailable
	} from '#lib/domain/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';
	import GuidedPathList from './GuidedPathList.svelte';
	import V2Tree from './V2Tree.svelte';

	let surface = $state<'path' | 'tree'>('path');
	const data = $derived(userDataStore.data ?? createDefaultUserData());
	const path = $derived(deriveV2GuidedPath(contentCatalogV2, data));
	const pathTopics = $derived(getV2GuidedPathTopics(contentCatalogV2));
	const mixedQuizAvailable = $derived(
		isV2MixedQuizAvailable(contentCatalogV2, data, new Date().toISOString())
	);

	onMount(() => {
		void userDataStore.init();
	});
</script>

<div class="space-y-4" data-testid="guided-home">
	<Card.Root class="overflow-hidden border-primary/15 shadow-sm">
		<div class="space-y-4 p-6 sm:p-8">
			<div class="space-y-1">
				<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
					{m.home_label()}
				</p>
				<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
					{m.home_guided_title()}
				</h1>
			</div>
			<div class="flex flex-wrap items-center gap-3">
				{#if path.target}
					<Button
						variant="outline"
						size="lg"
						class="h-11 px-5"
						href={resolve('/tutorials/[activityId]', { activityId: path.target.id })}
						data-testid="next-tutorial"
					>
						<span class="sr-only">{m.home_next_tutorial()} : </span>{path.state === 'start'
							? m.home_start()
							: m.home_continue()}
					</Button>
				{:else}
					<Button
						variant="outline"
						size="lg"
						class="h-11 px-5"
						disabled
						data-testid="next-tutorial"
					>
						{m.home_path_complete()}
					</Button>
				{/if}
				{#if mixedQuizAvailable}
					<Button
						variant="outline"
						size="lg"
						class="h-11 px-5"
						href={resolve('/quizzes/mixed')}
						data-testid="next-quiz"
					>
						{m.home_next_quiz()}
					</Button>
				{/if}
			</div>
		</div>
	</Card.Root>

	<Card.Root id="parcours">
		<Card.Header class="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
			<div class="space-y-1">
				<Card.Title class="text-base">
					{surface === 'path' ? m.home_path_heading() : m.home_surface_topics()}
				</Card.Title>
				<Card.Description class="text-xs">
					{m.home_path_description()}
				</Card.Description>
			</div>
			<ButtonGroup.Root aria-label={m.home_view_switch_label()} data-testid="surface-switch">
				<Button
					variant={surface === 'path' ? 'default' : 'outline'}
					size="sm"
					class="h-7 px-2.5 text-xs"
					aria-pressed={surface === 'path'}
					data-testid="surface-path"
					onclick={() => (surface = 'path')}
				>
					{m.home_surface_path()}
				</Button>
				<Button
					variant={surface === 'tree' ? 'default' : 'outline'}
					size="sm"
					class="h-7 px-2.5 text-xs"
					aria-pressed={surface === 'tree'}
					data-testid="surface-tree"
					onclick={() => (surface = 'tree')}
				>
					{m.home_surface_topics()}
				</Button>
			</ButtonGroup.Root>
		</Card.Header>
		<Card.Content class="px-3 pt-0 pb-4">
			{#if surface === 'path'}
				<GuidedPathList topics={pathTopics} targetId={path.targetId} {data} />
			{:else}
				<V2Tree />
			{/if}
		</Card.Content>
	</Card.Root>
</div>
