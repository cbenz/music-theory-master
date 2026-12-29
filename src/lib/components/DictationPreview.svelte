<script lang="ts">
	import DictationPreviewCard from './DictationPreviewCard.svelte';
	import { variantsForGroup, type DictationPreviewGroup } from './dictation-preview-variants.ts';

	let { group }: { group: DictationPreviewGroup } = $props();

	let variants = $derived(variantsForGroup(group));
</script>

{#each variants as variant (variant.id)}
	<DictationPreviewCard
		question={variant.question}
		regenerate={variant.regenerate}
		testId={`bench-dictation-${variant.id}`}
	/>
{/each}
