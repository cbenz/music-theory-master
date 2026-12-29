<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { handleTapShortcut } from './dictation-keyboard.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		disabled = false,
		playing,
		startLabel,
		statusText,
		validateDisabled,
		startTestId,
		padTestId,
		validateTestId,
		statusTestId,
		onStart,
		onTap,
		onValidate
	}: {
		disabled?: boolean;
		playing: boolean;
		startLabel: string;
		statusText: string;
		validateDisabled: boolean;
		startTestId: string;
		padTestId: string;
		validateTestId: string;
		statusTestId: string;
		onStart: () => void;
		onTap: () => void;
		onValidate: () => void;
	} = $props();

	function handlePadPointerDown(event: PointerEvent): void {
		event.preventDefault();
		onTap();
	}

	function handlePadClick(event: MouseEvent): void {
		if (event.detail === 0) onTap();
	}

	function handleKeydown(event: KeyboardEvent): void {
		handleTapShortcut(event, onTap);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex flex-wrap items-center gap-3">
	<Button size="sm" {disabled} onclick={onStart} data-testid={startTestId}>
		{startLabel}
	</Button>
	<Button
		size="sm"
		variant="secondary"
		disabled={disabled || !playing}
		onpointerdown={handlePadPointerDown}
		onclick={handlePadClick}
		aria-keyshortcuts="J"
		data-testid={padTestId}
	>
		{m.dictation_tapping_pad()}
	</Button>
	<Button size="sm" disabled={validateDisabled} onclick={onValidate} data-testid={validateTestId}>
		{m.quiz_validate()}
	</Button>
</div>

<p class="text-sm text-muted-foreground" data-testid={statusTestId}>{statusText}</p>
