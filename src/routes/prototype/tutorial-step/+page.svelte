<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PrototypeReadout from './PrototypeReadout.svelte';
	import SkipDialog from './SkipDialog.svelte';
	import TutorialStep from './TutorialStep.svelte';
	import { LESSON, TutorialPrototypeState } from './prototype-state.svelte';

	// Throwaway UI prototype of the tutorial Step experience.

	const prototype = new TutorialPrototypeState();
	prototype.hydrateFromUrl(page.url.searchParams.get('step'));

	$effect(() => {
		const target = prototype.finished ? LESSON.totalSteps + 1 : prototype.step;
		const current = new URL(window.location.href).searchParams.get('step');
		if (current === String(target)) return;
		void goto(resolve(`/prototype/tutorial-step?step=${target}`), {
			replace: true,
			shallow: true,
			reset: false
		});
	});

	function isTypingTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement)) return false;
		if (target.isContentEditable) return true;
		return (
			target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
		);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			if (prototype.confirmSkipOpen) {
				prototype.cancelSkip();
				return;
			}
			if (prototype.helpOpen) {
				prototype.closeHelp();
				return;
			}
		}

		if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			if (isTypingTarget(event.target)) return;
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (prototype.confirmSkipOpen || prototype.helpOpen) return;
			event.preventDefault();
			prototype.triggerRelative(event.key === 'ArrowUp' ? 1 : -1);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="pb-20" data-testid="tutorial-step-prototype">
	<PrototypeReadout state={prototype} />
	<TutorialStep state={prototype} />
</div>

<SkipDialog state={prototype} />
