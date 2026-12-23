<script lang="ts">
	import PrototypeReadout from './PrototypeReadout.svelte';
	import SkipDialog from './SkipDialog.svelte';
	import TutorialStep from './TutorialStep.svelte';
	import { TutorialPrototypeState } from './prototype-state.svelte';

	// Throwaway UI prototype of the tutorial Step experience.

	const prototype = new TutorialPrototypeState();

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
