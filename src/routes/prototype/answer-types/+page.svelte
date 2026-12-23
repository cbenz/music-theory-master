<script lang="ts">
	import AnswerTypesFlow from './AnswerTypesFlow.svelte';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import { AnswerTypesPrototypeState } from './prototype-state.svelte';

	// Throwaway UI prototype: quiz answer inputs for different answer types,
	// rendered on /prototype/answer-types. No persistence, mock content only.

	const prototype = new AnswerTypesPrototypeState();
</script>

<svelte:head>
	<title>Prototype — types de réponse · Music Theory Master</title>
</svelte:head>

<div class="pb-24" data-testid="answer-types-prototype">
	<PrototypeReadout state={prototype} />
	<AnswerTypesFlow state={prototype} />
</div>
